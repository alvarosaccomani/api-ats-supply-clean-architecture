import { Request, Response } from "express";
import { Op } from "sequelize";
import { AuditLogUseCase } from "../../../application/audit-log/audit-log-use-case";
import { getPaginationQuery, paginateDbResult } from "../../services/paginator.service";
import { getAuthenticatedUserUuid, isAdminOrOwnerInCompany } from "../../utils/company-role.helper";

export class AuditLogController {
    constructor(private readonly auditLogUseCase: AuditLogUseCase) {
        this.getAllCtrl = this.getAllCtrl.bind(this);
        this.getByEntityCtrl = this.getByEntityCtrl.bind(this);
    }

    public async getAllCtrl(req: Request, res: Response) {
        try {
            const authenticatedUserUuid = getAuthenticatedUserUuid(req);
            if (!authenticatedUserUuid) {
                return res.status(401).json({
                    success: false,
                    message: "Usuario no autenticado."
                });
            }

            const cmp_uuid = (req.params.cmp_uuid || req.query.cmp_uuid || (req as any).tenant?.cmp_uuid) as string;
            if (!cmp_uuid) {
                return res.status(400).json({
                    success: false,
                    message: "No se pudieron recuperar los logs de auditoría.",
                    error: "Debe proporcionar el identificador de la empresa (cmp_uuid)."
                });
            }

            const isAdmin = await isAdminOrOwnerInCompany(authenticatedUserUuid, cmp_uuid);
            if (!isAdmin) {
                return res.status(403).json({
                    success: false,
                    message: "Solo los administradores tienen permiso para consultar el historial de auditoría."
                });
            }

            const page = req.query.page ? parseInt(req.query.page as string, 10) : (req.params.page ? parseInt(req.params.page, 10) : null);
            const perPage = req.query.perPage ? parseInt(req.query.perPage as string, 10) : (req.params.perPage ? parseInt(req.params.perPage, 10) : null);
            const entity = req.query.entity as string | undefined;
            const entityUuid = req.query.entityUuid as string | undefined;
            const action = req.query.action as string | undefined;
            const usr_uuid = req.query.usr_uuid as string | undefined;
            const startDate = req.query.startDate as string | undefined;
            const endDate = req.query.endDate as string | undefined;

            const where: any = {};
            if (entity) where.audl_entity = entity.trim().toUpperCase();
            if (entityUuid) where.audl_entityuuid = entityUuid.trim();
            if (action) where.audl_action = action.trim().toUpperCase();
            if (usr_uuid) where.usr_uuid = usr_uuid.trim();
            if (startDate || endDate) {
                where.audl_createdat = {};
                if (startDate) where.audl_createdat[Op.gte] = new Date(startDate);
                if (endDate) where.audl_createdat[Op.lte] = new Date(endDate);
            }

            if (page && perPage) {
                const paginationQuery = getPaginationQuery(page, perPage);
                const result = await this.auditLogUseCase.getAuditLogsAndCount(cmp_uuid, {
                    ...paginationQuery,
                    where
                });

                return res.status(200).json({
                    success: true,
                    message: "Logs de auditoría retornados.",
                    ...paginateDbResult(result, page, perPage)
                });
            }

            const logs = await this.auditLogUseCase.getAuditLogs(cmp_uuid, { where });
            return res.status(200).json({
                success: true,
                message: "Logs de auditoría retornados.",
                data: logs
            });
        } catch (error: any) {
            console.error("Error en getAllCtrl (audit-log controller):", error.message);
            return res.status(400).json({
                success: false,
                message: "No se pudieron recuperar los logs de auditoría.",
                error: error.message
            });
        }
    }

    public async getByEntityCtrl(req: Request, res: Response) {
        try {
            const authenticatedUserUuid = getAuthenticatedUserUuid(req);
            if (!authenticatedUserUuid) {
                return res.status(401).json({
                    success: false,
                    message: "Usuario no autenticado."
                });
            }

            const cmp_uuid = (req.params.cmp_uuid || (req as any).tenant?.cmp_uuid) as string;
            const { entity, entityUuid } = req.params;

            if (!cmp_uuid || !entity || !entityUuid) {
                return res.status(400).json({
                    success: false,
                    message: "No se pudieron recuperar los logs de auditoría.",
                    error: "Debe proporcionar cmp_uuid, entity y entityUuid."
                });
            }

            const isAdmin = await isAdminOrOwnerInCompany(authenticatedUserUuid, cmp_uuid);
            if (!isAdmin) {
                return res.status(403).json({
                    success: false,
                    message: "Solo los administradores tienen permiso para consultar el historial de auditoría."
                });
            }

            const logs = await this.auditLogUseCase.getAuditLogsByEntity(cmp_uuid, entity, entityUuid);
            return res.status(200).json({
                success: true,
                message: "Logs de auditoría retornados.",
                data: logs
            });
        } catch (error: any) {
            console.error("Error en getByEntityCtrl (audit-log controller):", error.message);
            return res.status(400).json({
                success: false,
                message: "No se pudieron recuperar los logs de auditoría.",
                error: error.message
            });
        }
    }
}
