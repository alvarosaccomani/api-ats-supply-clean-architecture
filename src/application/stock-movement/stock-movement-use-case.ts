import { StockMovementRepository } from "../../domain/stock-movement/stock-movement.repository";
import { StockMovementValue } from "../../domain/stock-movement/stock-movement.value";
import { StockMovementEntity, StockMovementType } from "../../domain/stock-movement/stock-movement.entity";
import { ProductRepository } from "../../domain/product/product.repository";
import { AuditLogUseCase } from "../audit-log/audit-log-use-case";
import { QueryOptions } from "../../domain/common";
import { TimezoneConverter } from "../../infrastructure/utils/TimezoneConverter";
import { sequelize } from "../../infrastructure/db/sequelize";

export interface RegisterMovementDTO {
    cmp_uuid: string;
    prd_uuid: string;
    usr_uuid: string;
    stkm_type: StockMovementType;
    stkm_quantity: number;
    stkm_referenceuuid?: string | null;
    stkm_notes?: string | null;
}

export class StockMovementUseCase {
    constructor(
        private readonly stockMovementRepository: StockMovementRepository,
        private readonly productRepository: ProductRepository,
        private readonly auditLogUseCase?: AuditLogUseCase
    ) {
        this.getMovements = this.getMovements.bind(this);
        this.getMovementsAndCount = this.getMovementsAndCount.bind(this);
        this.getDetailMovement = this.getDetailMovement.bind(this);
        this.registerMovement = this.registerMovement.bind(this);
        this.getDispatchStatus = this.getDispatchStatus.bind(this);
        this.deleteMovement = this.deleteMovement.bind(this);
    }

    private createHttpError(message: string, statusCode: number): Error & { statusCode: number } {
        const error = new Error(message) as Error & { statusCode: number };
        error.statusCode = statusCode;
        return error;
    }

    private formatMovement(movement: StockMovementEntity) {
        return {
            cmp_uuid: movement.cmp_uuid,
            stkm_uuid: movement.stkm_uuid,
            prd_uuid: movement.prd_uuid,
            usr_uuid: movement.usr_uuid,
            stkm_type: movement.stkm_type,
            stkm_quantity: Number(movement.stkm_quantity),
            stkm_previousstock: Number(movement.stkm_previousstock),
            stkm_newstock: Number(movement.stkm_newstock),
            stkm_referenceuuid: movement.stkm_referenceuuid ?? null,
            stkm_notes: movement.stkm_notes ?? null,
            stkm_createdat: TimezoneConverter.toIsoStringInTimezone(movement.stkm_createdat, 'America/Buenos_Aires'),
            stkm_updatedat: TimezoneConverter.toIsoStringInTimezone(movement.stkm_updatedat, 'America/Buenos_Aires'),
            product: movement.product ? {
                prd_uuid: movement.product.prd_uuid,
                prd_code: movement.product.prd_code,
                prd_name: movement.product.prd_name,
                prd_type: movement.product.prd_type,
                prd_unitlabel: movement.product.prd_unitlabel
            } : undefined,
            user: movement.user ? {
                usr_uuid: movement.user.usr_uuid,
                usr_nick: movement.user.usr_nick,
                usr_name: movement.user.usr_name,
                usr_surname: movement.user.usr_surname
            } : undefined
        };
    }

    public async getMovements(cmp_uuid: string, options?: QueryOptions) {
        try {
            if (!cmp_uuid) {
                throw new Error("Debe proporcionar un identificador de empresa válido.");
            }
            const movements = await this.stockMovementRepository.getMovements(cmp_uuid, options);
            if (!movements) {
                return [];
            }
            return movements.map(m => this.formatMovement(m));
        } catch (error: any) {
            console.error("Error en getMovements (use case):", error.message);
            throw error;
        }
    }

    public async getMovementsAndCount(cmp_uuid: string, options?: QueryOptions) {
        try {
            if (!cmp_uuid) {
                throw new Error("Debe proporcionar un identificador de empresa válido.");
            }
            const result = await this.stockMovementRepository.getMovementsAndCount(cmp_uuid, options);
            if (!result) {
                return { count: 0, rows: [] };
            }
            return {
                count: result.count,
                rows: result.rows.map(m => this.formatMovement(m))
            };
        } catch (error: any) {
            console.error("Error en getMovementsAndCount (use case):", error.message);
            throw error;
        }
    }

    public async getDetailMovement(cmp_uuid: string, stkm_uuid: string, options?: QueryOptions) {
        try {
            if (!cmp_uuid || !stkm_uuid) {
                throw new Error("Debe proporcionar cmp_uuid y stkm_uuid válidos.");
            }
            const movement = await this.stockMovementRepository.findMovementById(cmp_uuid, stkm_uuid, options);
            if (!movement) {
                throw new Error(`No se encontró el movimiento de stock con ID: ${stkm_uuid}`);
            }
            return this.formatMovement(movement);
        } catch (error: any) {
            console.error("Error en getDetailMovement (use case):", error.message);
            throw error;
        }
    }

    public async registerMovement(input: RegisterMovementDTO, options?: QueryOptions) {
        try {
            const { cmp_uuid, prd_uuid, usr_uuid, stkm_type, stkm_quantity, stkm_referenceuuid, stkm_notes } = input;
            if (!cmp_uuid || !prd_uuid || !usr_uuid) {
                throw new Error("cmp_uuid, prd_uuid y usr_uuid son campos obligatorios.");
            }

            const qty = Number(stkm_quantity);
            if (isNaN(qty) || (qty === 0 && stkm_type !== 'TRUCK_RETURN_IN')) {
                throw new Error("La cantidad del movimiento debe ser un número diferente de cero.");
            }

            // Validar que el producto exista en la compañía
            const product = await this.productRepository.findProductById(cmp_uuid, prd_uuid, options);
            if (!product) {
                throw new Error(`El producto con ID ${prd_uuid} no existe en la empresa.`);
            }

            // Normalización defensiva de dirección de stock según tipo de movimiento
            let delta = qty;
            if (stkm_type === 'ORDER_OUT' || stkm_type === 'BOM_CONSUMPTION' || stkm_type === 'WASTE' || stkm_type === 'TRUCK_LOAD_OUT') {
                delta = -Math.abs(qty);
            } else if (stkm_type === 'PRODUCTION_IN' || stkm_type === 'MANUAL_IN' || stkm_type === 'ORDER_CANCEL_IN' || stkm_type === 'TRUCK_RETURN_IN') {
                delta = Math.abs(qty);
            }

            const previousStock = Number(product.prd_currentstock) || 0.0;
            const newStock = previousStock + delta;

            const movementValue = new StockMovementValue({
                cmp_uuid,
                prd_uuid,
                usr_uuid,
                stkm_type,
                stkm_quantity: delta,
                stkm_previousstock: previousStock,
                stkm_newstock: newStock,
                stkm_referenceuuid,
                stkm_notes
            });

            // Registrar movimiento en el libro mayor
            const created = await this.stockMovementRepository.createMovement(movementValue, options);
            if (!created) {
                throw new Error("No se pudo asentar el movimiento en el Kardex.");
            }

            // Actualizar stock de balance en el catálogo del producto
            await this.productRepository.updateProductStock(cmp_uuid, prd_uuid, newStock, options);

            return this.formatMovement({
                ...created,
                product
            });
        } catch (error: any) {
            console.error("Error en registerMovement (use case):", error.message);
            throw error;
        }
    }

    public async getDispatchStatus(cmp_uuid: string, driver_uuid?: string) {
        try {
            if (!cmp_uuid) {
                throw new Error("Debe proporcionar cmp_uuid.");
            }
            const lastMovement = await this.stockMovementRepository.getLatestTruckMovement(cmp_uuid, undefined, driver_uuid);
            if (!lastMovement) {
                return {
                    isDispatched: false,
                    lastMovementType: null,
                    dispatchedAt: null
                };
            }

            const isDispatched = lastMovement.stkm_type === 'TRUCK_LOAD_OUT';
            return {
                isDispatched,
                lastMovementType: lastMovement.stkm_type,
                dispatchedAt: isDispatched
                    ? TimezoneConverter.toIsoStringInTimezone(lastMovement.stkm_createdat, 'America/Buenos_Aires')
                    : null
            };
        } catch (error: any) {
            console.error("Error en getDispatchStatus (use case):", error.message);
            throw error;
        }
    }

    public async deleteMovement(
        cmp_uuid: string,
        stkm_uuid: string,
        usr_uuid_operator: string,
        reason: string,
        options?: QueryOptions
    ) {
        if (!cmp_uuid || !stkm_uuid || !usr_uuid_operator) {
            throw this.createHttpError("Debe proporcionar cmp_uuid, stkm_uuid y usuario operador válidos.", 400);
        }

        const trimmedReason = (reason ?? '').trim();
        if (trimmedReason.length < 3) {
            throw this.createHttpError("Debe indicar un motivo de al menos 3 caracteres para eliminar el movimiento de stock.", 400);
        }

        const transaction = options?.transaction || await sequelize.transaction();
        const shouldCommit = !options?.transaction;

        try {
            const movement = await this.stockMovementRepository.findMovementById(cmp_uuid, stkm_uuid, { transaction });
            if (!movement) {
                throw this.createHttpError(`No se encontró el movimiento de stock con ID: ${stkm_uuid}`, 404);
            }

            const product = await this.productRepository.findProductById(cmp_uuid, movement.prd_uuid, { transaction });
            if (!product) {
                throw this.createHttpError(`El producto con ID ${movement.prd_uuid} no existe en la empresa.`, 404);
            }

            const previousStock = Number(product.prd_currentstock) || 0;
            const movementQty = Number(movement.stkm_quantity) || 0;
            const revertedStock = Number((previousStock - movementQty).toFixed(4));

            await this.productRepository.updateProductStock(cmp_uuid, movement.prd_uuid, revertedStock, { transaction });
            await this.stockMovementRepository.deleteMovement(cmp_uuid, stkm_uuid, { transaction });

            if (this.auditLogUseCase) {
                await this.auditLogUseCase.recordAudit({
                    cmp_uuid,
                    usr_uuid: usr_uuid_operator,
                    audl_entity: 'STOCK_MOVEMENT',
                    audl_entityuuid: stkm_uuid,
                    audl_action: 'DELETE',
                    audl_summary: `Movimiento de stock eliminado (${movement.stkm_type}, cant: ${movementQty}) — ${product.prd_name || movement.prd_uuid}. Stock revertido de ${previousStock} a ${revertedStock}.`,
                    audl_before: {
                        movement,
                        prd_currentstock: previousStock
                    },
                    audl_after: {
                        deleted: true,
                        prd_uuid: movement.prd_uuid,
                        prd_currentstock: revertedStock
                    },
                    audl_reason: trimmedReason
                }, { transaction });
            }

            if (shouldCommit) {
                await transaction.commit();
            }

            return {
                deletedMovement: this.formatMovement(movement),
                prd_uuid: movement.prd_uuid,
                previousStock,
                revertedStock
            };
        } catch (error: any) {
            if (shouldCommit) {
                await transaction.rollback();
            }
            console.error("Error en deleteMovement (use case):", error.message);
            throw error;
        }
    }
}
