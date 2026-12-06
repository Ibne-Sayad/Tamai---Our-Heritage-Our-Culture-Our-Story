-- Admin editing is a separate capability; ordinary owner/reviewer RPCs remain unchanged.
begin;
-- Fail closed if hosted storage logic differs from the reviewed base migration.
do $check$ begin
 if regexp_replace((select prosrc from pg_proc where oid='private.can_write_object(text,text)'::regprocedure),'\s','','g')
 is distinct from regexp_replace($expected$
declare c public.contributions;
begin
 if auth.uid() is null or (storage.foldername(object_name))[1] is distinct from auth.uid()::text then return false; end if;
 if bucket='avatars' then return storage.extension(object_name) in ('jpg','jpeg','png','webp'); end if;
 if (bucket='contribution-images' and storage.extension(object_name) not in ('jpg','jpeg','png','webp')) or
 (bucket='contribution-documents' and storage.extension(object_name)<>'pdf') then return false; end if;
 if bucket not in ('contribution-images','contribution-documents') then return false; end if;
 select * into c from public.contributions where id::text=(storage.foldername(object_name))[2] for update;
 return found and c.user_id=auth.uid() and c.status in ('draft','needs_changes');
end; $expected$,'\s','','g') then raise exception 'Unverified storage write helper; review hosted definition before applying'; end if;
end; $check$;

create table public.contribution_edits (
 id bigint generated always as identity primary key,
 contribution_id uuid not null references public.contributions(id),
 admin_id uuid not null references public.profiles(id),
 created_at timestamptz not null default now(),
 changes jsonb not null
);
alter table public.contribution_edits enable row level security;
revoke all on public.contribution_edits from public,anon,authenticated;
grant select on public.contribution_edits to authenticated;
create policy admin_edit_history on public.contribution_edits for select to authenticated using
 (exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin'));

create function private.admin_editable_object(bucket text,object_name text) returns boolean
language sql stable security definer set search_path='' as $$
 select bucket in ('contribution-images','contribution-documents')
 and exists(select 1 from public.profiles where id=auth.uid() and role='admin')
 and exists(select 1 from public.contributions c where c.id::text=(storage.foldername(object_name))[2]
 and c.user_id::text=(storage.foldername(object_name))[1] and c.status in ('submitted','under_review','approved'));
$$;
create or replace function private.can_write_object(bucket text,object_name text) returns boolean
language plpgsql security definer set search_path='' as $$
declare c public.contributions;
begin
 if auth.uid() is null then return false; end if;
 if bucket='avatars' then return (storage.foldername(object_name))[1]=auth.uid()::text and storage.extension(object_name) in ('jpg','jpeg','png','webp'); end if;
 if (bucket='contribution-images' and storage.extension(object_name) not in ('jpg','jpeg','png','webp')) or
 (bucket='contribution-documents' and storage.extension(object_name)<>'pdf') then return false; end if;
 if bucket not in ('contribution-images','contribution-documents') then return false; end if;
 select * into c from public.contributions where id::text=(storage.foldername(object_name))[2] for update;
 return found and (storage.foldername(object_name))[1]=c.user_id::text and ((c.user_id=auth.uid() and c.status in ('draft','needs_changes')) or private.admin_editable_object(bucket,object_name));
end; $$;

-- Require audited metadata removal before admins may delete registered files.
-- This narrows DELETE only; normal owner draft/needs_changes behavior is unchanged.
create policy admin_registered_file_protection on storage.objects as restrictive for delete to authenticated
 using(not private.admin_editable_object(bucket_id,name) or not exists(
 select 1 from public.contribution_media m where m.bucket=bucket_id and m.path=name));

-- Admins also need SELECT for their newly uploaded, not-yet-registered objects.
create policy admin_edit_storage_read on storage.objects for select to authenticated
 using(private.admin_editable_object(bucket_id,name));

create function public.admin_edit_contribution(p_id uuid,p_data jsonb,p_updated_at timestamptz)
returns public.contributions language plpgsql security definer set search_path='' as $$
declare old public.contributions; result public.contributions; changes jsonb;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 select * into old from public.contributions where id=p_id for update;
 if not found or old.status not in ('submitted','under_review','approved') then raise exception 'not_editable'; end if;
 if p_updated_at is distinct from old.updated_at then raise exception 'stale_edit'; end if;
 if length(trim(coalesce(p_data->>'title','')))=0 or length(trim(coalesce(p_data->>'description','')))=0
 or length(trim(coalesce(p_data->>'source_information','')))=0 then raise exception 'incomplete'; end if;
 update public.contributions set title=p_data->>'title',description=p_data->>'description',
 contribution_type=p_data->>'contribution_type',approximate_year=coalesce(p_data->>'approximate_year',''),
 location_text=coalesce(p_data->>'location_text',''),source_information=p_data->>'source_information',
 additional_notes=coalesce(p_data->>'additional_notes',''),updated_at=clock_timestamp()
 where id=p_id returning * into result;
 select jsonb_object_agg(n.key,jsonb_build_object('before',o.value,'after',n.value)) into changes
 from jsonb_each(to_jsonb(result)) n join jsonb_each(to_jsonb(old)) o on o.key=n.key
 where n.key in ('title','description','contribution_type','approximate_year','location_text','source_information','additional_notes')
 and n.value is distinct from o.value;
 if changes is not null then insert into public.contribution_edits(contribution_id,admin_id,changes) values(p_id,auth.uid(),changes); end if;
 return result;
end; $$;

create function public.admin_register_media(p_contribution uuid,p_bucket text,p_path text,p_name text)
returns public.contribution_media language plpgsql security definer set search_path='' as $$
declare c public.contributions; result public.contribution_media;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 select * into c from public.contributions where id=p_contribution for update;
 if not found or not private.admin_editable_object(p_bucket,p_path) or (storage.foldername(p_path))[2]<>p_contribution::text then raise exception 'not_editable'; end if;
 if not c.rights_confirmed then raise exception 'rights_required'; end if;
 if not private.can_write_object(p_bucket,p_path) or not exists(select 1 from storage.objects where bucket_id=p_bucket and name=p_path) then raise exception 'invalid_file'; end if;
 if (select count(*) from public.contribution_media where contribution_id=p_contribution)>=7 then raise exception 'file_limit'; end if;
 insert into public.contribution_media(contribution_id,user_id,bucket,path,original_name)
 values(p_contribution,c.user_id,p_bucket,p_path,left(p_name,200)) returning * into result;
 insert into public.contribution_edits(contribution_id,admin_id,changes) values(p_contribution,auth.uid(),
 jsonb_build_object('attachment',jsonb_build_object('before',null,'after',jsonb_build_object('id',result.id,'name',result.original_name))));
 return result;
end; $$;
create function public.admin_remove_media(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare m public.contribution_media; c public.contributions;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 select * into m from public.contribution_media where id=p_id;
 select * into c from public.contributions where id=m.contribution_id for update;
 if c.id is null or c.status not in ('submitted','under_review','approved') then raise exception 'not_editable'; end if;
 delete from public.contribution_media where id=p_id returning * into m;
 if not found then raise exception 'not_found'; end if;
 insert into public.contribution_edits(contribution_id,admin_id,changes) values(c.id,auth.uid(),
 jsonb_build_object('attachment',jsonb_build_object('before',jsonb_build_object('id',m.id,'name',m.original_name),'after',null)));
end; $$;

alter function private.admin_editable_object(text,text) owner to postgres;
alter function public.admin_edit_contribution(uuid,jsonb,timestamptz) owner to postgres;
alter function public.admin_register_media(uuid,text,text,text) owner to postgres;
alter function public.admin_remove_media(uuid) owner to postgres;
revoke all on function private.admin_editable_object(text,text),public.admin_edit_contribution(uuid,jsonb,timestamptz),public.admin_register_media(uuid,text,text,text),public.admin_remove_media(uuid) from public,anon,authenticated;
grant execute on function private.admin_editable_object(text,text),public.admin_edit_contribution(uuid,jsonb,timestamptz),public.admin_register_media(uuid,text,text,text),public.admin_remove_media(uuid) to authenticated;
commit;
