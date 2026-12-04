import { v4 as uuidv4 } from "uuid";
import { AuditLogEntity, AuditLogCreateInput } from "./audit-log.entity";

export class AuditLogValue implements AuditLogEntity {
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

    constructor(data: AuditLogCreateInput) {
        this.cmp_uuid = data.cmp_uuid;
        this.audl_uuid = data.audl_uuid || uuidv4();
        this.usr_uuid = data.usr_uuid ?? null;
        this.audl_entity = data.audl_entity.trim().toUpperCase();
        this.audl_entityuuid = data.audl_entityuuid;
        this.audl_action = data.audl_action.trim().toUpperCase();
        this.audl_summary = data.audl_summary.trim();
        this.audl_before = data.audl_before ?? null;
        this.audl_after = data.audl_after ?? null;
        this.audl_reason = data.audl_reason ? data.audl_reason.trim() : null;
        this.audl_createdat = data.audl_createdat || new Date();
        this.audl_updatedat = new Date();
    }
}
