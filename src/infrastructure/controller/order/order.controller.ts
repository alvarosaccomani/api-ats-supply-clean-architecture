import { Request, Response } from "express";
import { OrderUseCase } from "../../../application/order/order-use-case";
import { getPaginationQuery, paginateDbResult } from "../../services/paginator.service";
import {
    getAuthenticatedUserUuid,
    isDriverOnlyUserInCompany,
    isSellerOnlyUserInCompany
} from "../../utils/company-role.helper";
import { Op } from "sequelize";

export class OrderController {
    constructor(private readonly orderUseCase: OrderUseCase) {
        this.getAllCtrl = this.getAllCtrl.bind(this);
        this.getCtrl = this.getCtrl.bind(this);
        this.insertCtrl = this.insertCtrl.bind(this);
        this.updateCtrl = this.updateCtrl.bind(this);
        this.assignDriverCtrl = this.assignDriverCtrl.bind(this);
        this.claimOrderCtrl = this.claimOrderCtrl.bind(this);
        this.releaseOrderCtrl = this.releaseOrderCtrl.bind(this);
        this.deleteCtrl = this.deleteCtrl.bind(this);
    }

    public async getAllCtrl(req: Request, res: Response) {
        try {
            const cmp_uuid = (req.params.cmp_uuid || req.query.cmp_uuid || (req as any).tenant?.cmp_uuid) as string;
            if (!cmp_uuid) {
                return res.status(400).json({
                    success: false,
                    message: "No se pudo recuperar los pedidos.",
                    error: "Debe proporcionar el identificador de la empresa (cmp_uuid)."
                });
            }

            const page = req.query.page ? parseInt(req.query.page as string) : (req.params.page ? parseInt(req.params.page) : null);
            const perPage = req.query.perPage ? parseInt(req.query.perPage as string) : (req.params.perPage ? parseInt(req.params.perPage) : null);
            const status = req.query.status as string | undefined;
            const cus_uuid = req.query.cus_uuid as string | undefined;
            const usr_uuid_seller = req.query.usr_uuid_seller as string | undefined;
            const usr_uuid_driver = req.query.usr_uuid_driver as string | undefined;
            const startDate = req.query.startDate as string | undefined;
            const endDate = req.query.endDate as string | undefined;
            const dateField = (req.query.dateField as string | undefined) || 'order';
            const scheduledDate = req.query.scheduledDate as string | undefined;
            const scheduledFrom = req.query.scheduledFrom as string | undefined;
            const scheduledTo = req.query.scheduledTo as string | undefined;
            const requiresInvoice = req.query.requiresInvoice !== undefined ? req.query.requiresInvoice === 'true' : undefined;

            const where: any = {};
            if (status) {
                where.ord_status = status;
            }
            if (cus_uuid) {
                where.cus_uuid = cus_uuid;
            }
            if (usr_uuid_seller) {
                where.usr_uuid_seller = usr_uuid_seller;
            }
            const authenticatedUserUuid = getAuthenticatedUserUuid(req);
            if (authenticatedUserUuid && await isSellerOnlyUserInCompany(authenticatedUserUuid, cmp_uuid)) {
                where.usr_uuid_seller = authenticatedUserUuid;
            }
            if (usr_uuid_driver) {
                where.usr_uuid_driver = usr_uuid_driver;
            }
            if (requiresInvoice !== undefined) {
                where.ord_requiresinvoice = requiresInvoice;
            }
            if (scheduledDate) {
                where.ord_scheduleddate = scheduledDate.trim().slice(0, 10);
            } else if (scheduledFrom || scheduledTo) {
                where.ord_scheduleddate = {};
                if (scheduledFrom) {
                    where.ord_scheduleddate[Op.gte] = scheduledFrom.trim().slice(0, 10);
                }
                if (scheduledTo) {
                    where.ord_scheduleddate[Op.lte] = scheduledTo.trim().slice(0, 10);
                }
            } else if (startDate || endDate) {
                if (dateField === 'scheduled') {
                    where.ord_scheduleddate = {};
                    if (startDate) {
                        where.ord_scheduleddate[Op.gte] = startDate.trim().slice(0, 10);
                    }
                    if (endDate) {
                        where.ord_scheduleddate[Op.lte] = endDate.trim().slice(0, 10);
                    }
                } else {
                    where.ord_orderdate = {};
                    if (startDate) {
                        where.ord_orderdate[Op.gte] = new Date(startDate);
                    }
                    if (endDate) {
                        where.ord_orderdate[Op.lte] = new Date(endDate);
                    }
                }
            }

            if (page && perPage) {
                const paginationQuery = getPaginationQuery(page, perPage);
                const result = await this.orderUseCase.getOrdersAndCount(cmp_uuid, {
                    ...paginationQuery,
                    where
                });

                return res.status(200).json({
                    success: true,
                    message: "Pedidos retornados.",
                    ...paginateDbResult(result, page, perPage)
                });
            } else {
                const orders = await this.orderUseCase.getOrders(cmp_uuid, { where });
                return res.status(200).json({
                    success: true,
                    message: "Pedidos retornados.",
                    data: orders
                });
            }
        } catch (error: any) {
            console.error("Error en getAllCtrl (order controller):", error.message);
            return res.status(400).json({
                success: false,
                message: "No se pudo recuperar los pedidos.",
                error: error.message
            });
        }
    }

    public async getCtrl(req: Request, res: Response) {
        try {
            const cmp_uuid = (req.params.cmp_uuid || (req as any).tenant?.cmp_uuid) as string;
            const ord_uuid = req.params.ord_uuid;

            if (!cmp_uuid || !ord_uuid) {
                return res.status(400).json({
                    success: false,
                    message: "No se pudo recuperar el pedido.",
                    error: "Debe proporcionar cmp_uuid y ord_uuid."
                });
            }

            const order = await this.orderUseCase.getDetailOrder(cmp_uuid, ord_uuid);
            const authenticatedUserUuid = getAuthenticatedUserUuid(req);
            if (authenticatedUserUuid && await isSellerOnlyUserInCompany(authenticatedUserUuid, cmp_uuid) && order.usr_uuid_seller !== authenticatedUserUuid) {
                return res.status(403).json({
                    success: false,
                    message: "No tienes permiso para ver pedidos de otros vendedores."
                });
            }

            return res.status(200).json({
                success: true,
                message: "Pedido retornado.",
                data: order
            });
        } catch (error: any) {
            console.error("Error en getCtrl (order controller):", error.message);
            return res.status(404).json({
                success: false,
                message: "No se pudo recuperar el pedido.",
                error: error.message
            });
        }
    }

    public async insertCtrl(req: Request, res: Response) {
        try {
            const cmp_uuid = (req.params.cmp_uuid || req.body.cmp_uuid || (req as any).tenant?.cmp_uuid) as string;
            const { cus_uuid, usr_uuid_driver, ord_orderdate, ord_scheduleddate, ord_deliverydate, ord_status, ord_requiresinvoice, ord_notes, details } = req.body;

            if (!cmp_uuid) {
                return res.status(400).json({
                    success: false,
                    message: "No se pudo registrar el pedido.",
                    error: "Debe proporcionar el identificador de la empresa (cmp_uuid)."
                });
            }

            const authenticatedUserUuid = getAuthenticatedUserUuid(req);
            const sellerOnly = authenticatedUserUuid
                ? await isSellerOnlyUserInCompany(authenticatedUserUuid, cmp_uuid)
                : false;

            const usr_uuid_seller = sellerOnly
                ? authenticatedUserUuid!
                : (req.body.usr_uuid_seller || authenticatedUserUuid || undefined);
            const effectiveOrderStatus = sellerOnly ? 'PENDIENTE_DE_ENTREGA' : ord_status;
            const effectiveDeliveryDate = sellerOnly ? null : ord_deliverydate;

            const order = await this.orderUseCase.createOrder({
                cmp_uuid,
                cus_uuid,
                usr_uuid_seller,
                usr_uuid_driver,
                ord_orderdate,
                ord_scheduleddate,
                ord_deliverydate: effectiveDeliveryDate,
                ord_status: effectiveOrderStatus,
                ord_requiresinvoice: ord_requiresinvoice !== undefined ? Boolean(ord_requiresinvoice) : undefined,
                ord_notes,
                details: details || []
            });

            return res.status(201).json({
                success: true,
                message: "Pedido creado con éxito.",
                data: order
            });
        } catch (error: any) {
            console.error("Error en insertCtrl (order controller):", error.message);
            return res.status(400).json({
                success: false,
                message: "No se pudo registrar el pedido.",
                error: error.message
            });
        }
    }

    public async updateCtrl(req: Request, res: Response) {
        try {
            const cmp_uuid = (req.params.cmp_uuid || req.body.cmp_uuid || (req as any).tenant?.cmp_uuid) as string;
            const ord_uuid = req.params.ord_uuid;
            const { cus_uuid, usr_uuid_driver, ord_scheduleddate, ord_deliverydate, ord_status, ord_requiresinvoice, ord_notes, change_reason, details } = req.body;

            if (!cmp_uuid || !ord_uuid) {
                return res.status(400).json({
                    success: false,
                    message: "No se pudo actualizar el pedido.",
                    error: "Debe proporcionar cmp_uuid y ord_uuid."
                });
            }

            const authenticatedUserUuid = getAuthenticatedUserUuid(req);
            if (authenticatedUserUuid && await isSellerOnlyUserInCompany(authenticatedUserUuid, cmp_uuid)) {
                return res.status(403).json({
                    success: false,
                    message: "Los vendedores no tienen permiso para cobrar o modificar pedidos."
                });
            }

            const usr_uuid_operator = authenticatedUserUuid || undefined;

            const updated = await this.orderUseCase.updateOrder(cmp_uuid, ord_uuid, {
                cus_uuid,
                usr_uuid_driver,
                usr_uuid_operator,
                ord_scheduleddate,
                ord_deliverydate,
                ord_status,
                ord_requiresinvoice: ord_requiresinvoice !== undefined ? Boolean(ord_requiresinvoice) : undefined,
                ord_notes,
                change_reason,
                details
            });

            return res.status(200).json({
                success: true,
                message: "Pedido actualizado con éxito.",
                data: updated
            });
        } catch (error: any) {
            console.error("Error en updateCtrl (order controller):", error.message);
            return res.status(400).json({
                success: false,
                message: "No se pudo actualizar el pedido.",
                error: error.message
            });
        }
    }

    public async assignDriverCtrl(req: Request, res: Response) {
        try {
            const cmp_uuid = (req.body.cmp_uuid || (req as any).tenant?.cmp_uuid) as string;
            const { ord_uuids, usr_uuid_driver } = req.body;
            const usr_uuid_operator = getAuthenticatedUserUuid(req);

            if (!usr_uuid_operator) {
                return res.status(401).json({
                    success: false,
                    message: "Usuario no autenticado.",
                    error: "No se pudo identificar el usuario autenticado."
                });
            }

            if (!cmp_uuid || !ord_uuids || !Array.isArray(ord_uuids) || ord_uuids.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Debe proporcionar cmp_uuid y una lista de ord_uuids."
                });
            }

            const isDriverOnly = await isDriverOnlyUserInCompany(usr_uuid_operator, cmp_uuid);
            if (isDriverOnly) {
                return res.status(403).json({
                    success: false,
                    message: "No tiene permisos para asignar choferes manualmente. Utilice las acciones de tomar o liberar pedido."
                });
            }

            const updatedOrders = [];
            for (const ord_uuid of ord_uuids) {
                const updated = await this.orderUseCase.updateOrder(cmp_uuid, ord_uuid, {
                    usr_uuid_driver: usr_uuid_driver ?? null,
                    usr_uuid_operator
                });
                updatedOrders.push(updated);
            }

            return res.status(200).json({
                success: true,
                message: "Chofer asignado a los pedidos con éxito.",
                data: updatedOrders
            });
        } catch (error: any) {
            console.error("Error en assignDriverCtrl (order controller):", error.message);
            return res.status(400).json({
                success: false,
                message: "Error al asignar chofer a los pedidos.",
                error: error.message
            });
        }
    }

    public async claimOrderCtrl(req: Request, res: Response) {
        try {
            const cmp_uuid = req.params.cmp_uuid as string;
            const ord_uuid = req.params.ord_uuid as string;
            const usr_uuid_driver = ((req as any).user?.sub || (req as any).user?.usr_uuid) as string | undefined;

            if (!cmp_uuid || !ord_uuid) {
                return res.status(400).json({
                    success: false,
                    message: "No se pudo asignar el pedido.",
                    error: "Debe proporcionar cmp_uuid y ord_uuid."
                });
            }

            if (!usr_uuid_driver) {
                return res.status(401).json({
                    success: false,
                    message: "Usuario no autenticado.",
                    error: "No se pudo identificar el chofer autenticado."
                });
            }

            const data = await this.orderUseCase.claimOrder(cmp_uuid, ord_uuid, usr_uuid_driver);
            return res.status(200).json({
                success: true,
                message: "Pedido asignado correctamente",
                data
            });
        } catch (error: any) {
            const statusCode = typeof error?.statusCode === 'number' ? error.statusCode : 500;
            console.error("Error en claimOrderCtrl (order controller):", error.message);
            return res.status(statusCode).json({
                success: false,
                message: error.message || "No se pudo asignar el pedido.",
                error: error.message
            });
        }
    }

    public async releaseOrderCtrl(req: Request, res: Response) {
        try {
            const cmp_uuid = req.params.cmp_uuid as string;
            const ord_uuid = req.params.ord_uuid as string;
            const usr_uuid_driver = ((req as any).user?.sub || (req as any).user?.usr_uuid) as string | undefined;

            if (!cmp_uuid || !ord_uuid) {
                return res.status(400).json({
                    success: false,
                    message: "No se pudo liberar el pedido.",
                    error: "Debe proporcionar cmp_uuid y ord_uuid."
                });
            }

            if (!usr_uuid_driver) {
                return res.status(401).json({
                    success: false,
                    message: "Usuario no autenticado.",
                    error: "No se pudo identificar el chofer autenticado."
                });
            }

            const data = await this.orderUseCase.releaseOrder(cmp_uuid, ord_uuid, usr_uuid_driver);
            return res.status(200).json({
                success: true,
                message: "Pedido liberado correctamente",
                data
            });
        } catch (error: any) {
            const statusCode = typeof error?.statusCode === 'number' ? error.statusCode : 500;
            console.error("Error en releaseOrderCtrl (order controller):", error.message);
            return res.status(statusCode).json({
                success: false,
                message: error.message || "No se pudo liberar el pedido.",
                error: error.message
            });
        }
    }

    public async deleteCtrl(req: Request, res: Response) {
        try {
            const cmp_uuid = (req.params.cmp_uuid || (req as any).tenant?.cmp_uuid) as string;
            const ord_uuid = req.params.ord_uuid;

            if (!cmp_uuid || !ord_uuid) {
                return res.status(400).json({
                    success: false,
                    message: "No se pudo eliminar el pedido.",
                    error: "Debe proporcionar cmp_uuid y ord_uuid."
                });
            }

            const authenticatedUserUuid = getAuthenticatedUserUuid(req);
            if (authenticatedUserUuid && await isSellerOnlyUserInCompany(authenticatedUserUuid, cmp_uuid)) {
                return res.status(403).json({
                    success: false,
                    message: "Los vendedores no tienen permiso para eliminar pedidos."
                });
            }

            const deleted = await this.orderUseCase.deleteOrder(cmp_uuid, ord_uuid);
            return res.status(200).json({
                success: true,
                message: "Pedido eliminado con éxito.",
                data: deleted
            });
        } catch (error: any) {
            console.error("Error en deleteCtrl (order controller):", error.message);
            return res.status(400).json({
                success: false,
                message: "No se pudo eliminar el pedido.",
                error: error.message
            });
        }
    }
}
