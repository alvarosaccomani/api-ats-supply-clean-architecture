import { AuditLogEntity } from "../../../domain/audit-log/audit-log.entity";
import { AuditLogRepository } from "../../../domain/audit-log/audit-log.repository";
import { QueryOptions } from "../../../domain/common";
import { SequelizeAuditLog } from "../../model/audit-log/audit-log.model";
import { SequelizeUser } from "../../model/user/user.model";

export class SequelizeAuditLogRepository implements AuditLogRepository {
    private readonly defaultInclude = [
        {
            model: SequelizeUser,
            as: 'user',
            attributes: ['usr_uuid', 'usr_name', 'usr_surname', 'usr_email']
        }
    ];

    async createLog(log: AuditLogEntity, options?: QueryOptions): Promise<AuditLogEntity> {
        try {
            const created = await SequelizeAuditLog.create(log as any, {
                transaction: options?.transaction
            });
            return created.get({ plain: true }) as AuditLogEntity;
        } catch (error: any) {
            console.error("Error en createLog (audit-log repository):", error.message);
            throw error;
        }
    }

    async getLogs(cmp_uuid: string, options?: QueryOptions): Promise<AuditLogEntity[]> {
        try {
            const whereClause: any = { cmp_uuid };
            if (options?.where) {
                Object.assign(whereClause, options.where);
            }

            const rows = await SequelizeAuditLog.findAll({
                where: whereClause,
                include: this.defaultInclude,
                limit: options?.limit,
                offset: options?.offset,
                order: options?.order ?? [['audl_createdat', 'DESC']],
                transaction: options?.transaction
            });

            return rows.map((r) => r.get({ plain: true }) as AuditLogEntity);
        } catch (error: any) {
            console.error("Error en getLogs (audit-log repository):", error.message);
            throw error;
        }
    }

    async getLogsAndCount(cmp_uuid: string, options?: QueryOptions): Promise<{ count: number; rows: AuditLogEntity[] }> {
        try {
            const whereClause: any = { cmp_uuid };
            if (options?.where) {
                Object.assign(whereClause, options.where);
            }

            const { count, rows } = await SequelizeAuditLog.findAndCountAll({
                where: whereClause,
                include: this.defaultInclude,
                distinct: true,
                limit: options?.limit,
                offset: options?.offset,
                order: options?.order ?? [['audl_createdat', 'DESC']],
                transaction: options?.transaction
            });

            return {
                count,
                rows: rows.map((r) => r.get({ plain: true }) as AuditLogEntity)
            };
        } catch (error: any) {
            console.error("Error en getLogsAndCount (audit-log repository):", error.message);
            throw error;
        }
    }

    async getLogsByEntity(cmp_uuid: string, entity: string, entityUuid: string, options?: QueryOptions): Promise<AuditLogEntity[]> {
        try {
            const rows = await SequelizeAuditLog.findAll({
                where: {
                    cmp_uuid,
                    audl_entity: entity.trim().toUpperCase(),
                    audl_entityuuid: entityUuid
                },
                include: this.defaultInclude,
                order: [['audl_createdat', 'DESC']],
                transaction: options?.transaction
            });

            return rows.map((r) => r.get({ plain: true }) as AuditLogEntity);
        } catch (error: any) {
            console.error("Error en getLogsByEntity (audit-log repository):", error.message);
            throw error;
        }
    }
}
