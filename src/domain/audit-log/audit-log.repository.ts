import { AuditLogEntity } from "./audit-log.entity";
import { QueryOptions } from "../common";

export interface AuditLogRepository {
    createLog(log: AuditLogEntity, options?: QueryOptions): Promise<AuditLogEntity>;
    getLogs(cmp_uuid: string, options?: QueryOptions): Promise<AuditLogEntity[]>;
    getLogsAndCount(cmp_uuid: string, options?: QueryOptions): Promise<{ count: number; rows: AuditLogEntity[] }>;
    getLogsByEntity(cmp_uuid: string, entity: string, entityUuid: string, options?: QueryOptions): Promise<AuditLogEntity[]>;
}
