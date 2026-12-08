export const contactTopics=["general","correction","privacy","content_removal","data_export","account_deletion"] as const;
export type ContactTopic=typeof contactTopics[number];
export interface ContactRequest {id:string;requester_id:string|null;topic:ContactTopic;message:string;reply_email:string;reference_path:string;status:"open"|"under_review"|"resolved"|"rejected";review_notes:string;created_at:string;updated_at:string;}
export interface ContactEvent {id:number;request_id:string;actor_id:string|null;created_at:string;before_values:Record<string,unknown>|null;after_values:Record<string,unknown>;}
