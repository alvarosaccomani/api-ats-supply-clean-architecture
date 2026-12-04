import { Express } from "express";
import { SequelizeAuditLogRepository } from "../../repository/audit-log/sequelize-audit-log.repository";
import { AuditLogUseCase } from "../../../application/audit-log/audit-log-use-case";
import { AuditLogController } from "../../controller/audit-log/audit-log.controller";
import { authMiddleware, tenantMiddleware } from "../../middlewares";
import SocketAdapter from "../../services/socketAdapter";

function configureAuditLogRoutes(app: Express, socketAdapter?: SocketAdapter) {
    const repository = new SequelizeAuditLogRepository();
    const useCase = new AuditLogUseCase(repository);
    const controller = new AuditLogController(useCase);

    const basePrefix = process.env.BASE_URL_API || 'api';

    app.get(`/${basePrefix}/audit-logs/:cmp_uuid/:entity/:entityUuid`, authMiddleware, tenantMiddleware, controller.getByEntityCtrl);
    app.get(`/${basePrefix}/audit-logs/:cmp_uuid/:page?/:perPage?`, authMiddleware, tenantMiddleware, controller.getAllCtrl);
}

export default configureAuditLogRoutes;
