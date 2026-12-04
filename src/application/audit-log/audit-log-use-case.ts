import { AuditLogCreateInput, AuditLogEntity, AuditLogRepository, AuditLogValue } from "../../domain/audit-log";
import { QueryOptions } from "../../domain/common";
import { TimezoneConverter } from "../../infrastructure/utils/TimezoneConverter";

export class AuditLogUseCase {
    constructor(private readonly auditLogRepository: AuditLogRepository) {
        this.recordAudit = this.recordAudit.bind(this);
        this.getAuditLogs = this.getAuditLogs.bind(this);
        this.getAuditLogsAndCount = this.getAuditLogsAndCount.bind(this);
        this.getAuditLogsByEntity = this.getAuditLogsByEntity.bind(this);
    }

    private formatLog(log: AuditLogEntity) {
        return {
            cmp_uuid: log.cmp_uuid,
            audl_uuid: log.audl_uuid,
            usr_uuid: log.usr_uuid ?? null,
            audl_entity: log.audl_entity,
            audl_entityuuid: log.audl_entityuuid,
            audl_action: log.audl_action,
            audl_summary: log.audl_summary,
            audl_before: log.audl_before ?? null,
            audl_after: log.audl_after ?? null,
            audl_reason: log.audl_reason ?? null,
            audl_createdat: log.audl_createdat
                ? TimezoneConverter.toIsoStringInTimezone(log.audl_createdat, 'America/Buenos_Aires')
                : null,
            audl_updatedat: log.audl_updatedat
                ? TimezoneConverter.toIsoStringInTimezone(log.audl_updatedat, 'America/Buenos_Aires')
                : null,
            user: log.user
                ? {
                    usr_uuid: log.user.usr_uuid,
                    usr_name: log.user.usr_name,
                    usr_surname: log.user.usr_surname,
                    usr_email: log.user.usr_email
                }
                : undefined
        };
    }

    public async recordAudit(input: AuditLogCreateInput, options?: QueryOptions) {
        if (!input.cmp_uuid || !input.audl_entity || !input.audl_entityuuid || !input.audl_action || !input.audl_summary) {
            throw new Error("Datos incompletos para registrar log de auditoría.");
        }

        const value = new AuditLogValue(input);
        const created = await this.auditLogRepository.createLog(value, options);
        return this.formatLog(created);
    }

    public async getAuditLogs(cmp_uuid: string, options?: QueryOptions) {
        if (!cmp_uuid) {
            throw new Error("Debe proporcionar cmp_uuid válido.");
        }
        const logs = await this.auditLogRepository.getLogs(cmp_uuid, options);
        return logs.map((l) => this.formatLog(l));
    }

    public async getAuditLogsAndCount(cmp_uuid: string, options?: QueryOptions) {
        if (!cmp_uuid) {
            throw new Error("Debe proporcionar cmp_uuid válido.");
        }
        const result = await this.auditLogRepository.getLogsAndCount(cmp_uuid, options);
        return {
            count: result.count,
            rows: result.rows.map((l) => this.formatLog(l))
        };
    }

    public async getAuditLogsByEntity(cmp_uuid: string, entity: string, entityUuid: string, options?: QueryOptions) {
        if (!cmp_uuid || !entity || !entityUuid) {
            throw new Error("Debe proporcionar cmp_uuid, entity y entityUuid válidos.");
        }
        const logs = await this.auditLogRepository.getLogsByEntity(cmp_uuid, entity, entityUuid, options);
        return logs.map((l) => this.formatLog(l));
    }
}
