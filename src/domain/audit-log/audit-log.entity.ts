import { UserEntity } from "../user/user.entity";

export interface AuditLogEntity {
    cmp_uuid: string;
    audl_uuid: string;
    usr_uuid?: string | null;
    audl_entity: string;
    audl_entityuuid: string;
    audl_action: string;
    audl_summary: string;
    audl_before?: Record<string, any> | null;
    audl_after?: Record<string, any> | null;
    audl_reason?: string | null;
    audl_createdat?: Date;
    audl_updatedat?: Date;
    user?: Pick<UserEntity, 'usr_uuid' | 'usr_name' | 'usr_surname' | 'usr_email'>;
}

export interface AuditLogCreateInput {
    cmp_uuid: string;
    audl_uuid?: string;
    usr_uuid?: string | null;
    audl_entity: string;
    audl_entityuuid: string;
    audl_action: string;
    audl_summary: string;
    audl_before?: Record<string, any> | null;
    audl_after?: Record<string, any> | null;
    audl_reason?: string | null;
    audl_createdat?: Date;
}
