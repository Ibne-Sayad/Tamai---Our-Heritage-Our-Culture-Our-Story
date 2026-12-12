export interface AdminApplication{id:string;message:string;status:"pending"|"approved"|"rejected";decision_notes:string;created_at:string;reviewed_at:string|null;}
export interface ManagedApplication{ id:string;user_id:string;full_name:string;message:string;status:string;created_at:string; }
export interface ManagedAdmin{id:string;full_name:string;role:"admin"|"super_admin";}
export interface AdminCandidate{id:string;full_name:string;}
export interface AdminRoleEvent{id:number;actor_id:string|null;target_id:string|null;action:string;previous_role:string|null;new_role:string|null;application_id:string|null;notes:string;created_at:string;}
export interface AdminManagementData{applications:ManagedApplication[];admins:ManagedAdmin[];candidates:AdminCandidate[];events:AdminRoleEvent[];}
