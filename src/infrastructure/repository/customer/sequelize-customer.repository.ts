import { Op, where as sequelizeWhere, fn, col } from "sequelize";
import { CustomerEntity, CustomerCreateInput, CustomerUpdateData } from "../../../domain/customer/customer.entity";
import { CustomerRepository } from "../../../domain/customer/customer.repository";
import { SequelizeCustomer } from "../../model/customer/customer.model";
import { SequelizePriceTier } from "../../model/price-tier/price-tier.model";
import { QueryOptions } from "../../../domain/common";

export class SequelizeCustomerRepository implements CustomerRepository {
    private static readonly ACCENT_SOURCE = 'áéíóúüñàèìòùâêîôûäëïö';
    private static readonly ACCENT_TARGET = 'aeiouunaeiouaeiouaeio';
    private static readonly SEARCHABLE_FIELDS = ['cus_name', 'cus_address', 'cus_contactname', 'cus_phone'] as const;

    private readonly defaultInclude = [
        {
            model: SequelizePriceTier,
            as: 'priceTier',
            attributes: ['prct_uuid', 'prct_code', 'prct_name', 'prct_isdefault']
        }
    ];

    private buildWhereClause(cmp_uuid: string, options?: QueryOptions): any {
        const conditions: any[] = [{ cmp_uuid }];

        if (
            options?.where &&
            (Object.keys(options.where).length > 0 || Object.getOwnPropertySymbols(options.where).length > 0)
        ) {
            conditions.push(options.where);
        }

        const rawSearch = options?.search?.trim();
        if (rawSearch && rawSearch.toLowerCase() !== 'all') {
            const normalizedSearch = rawSearch
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase();

            const tokens = normalizedSearch.split(/\s+/).filter(Boolean);

            for (const token of tokens) {
                const escapedToken = token.replace(/[\\%_]/g, '\\$&');
                const pattern = `%${escapedToken}%`;

                conditions.push({
                    [Op.or]: SequelizeCustomerRepository.SEARCHABLE_FIELDS.map((field) =>
                        sequelizeWhere(
                            fn(
                                'translate',
                                fn('lower', fn('COALESCE', col(`${SequelizeCustomer.name}.${field}`), '')),
                                SequelizeCustomerRepository.ACCENT_SOURCE,
                                SequelizeCustomerRepository.ACCENT_TARGET
                            ),
                            { [Op.iLike]: pattern }
                        )
                    )
                });
            }
        }

        return conditions.length === 1 ? conditions[0] : { [Op.and]: conditions };
    }

    async getCustomers(cmp_uuid: string, options?: QueryOptions): Promise<CustomerEntity[] | null> {
        try {
            const whereClause = this.buildWhereClause(cmp_uuid, options);

            const customers = await SequelizeCustomer.findAll({
                where: whereClause,
                include: this.defaultInclude,
                limit: options?.limit,
                offset: options?.offset,
                order: options?.order ?? [['cus_name', 'ASC']],
                transaction: options?.transaction
            });

            if (!customers) {
                return null;
            }
            return customers.map(c => c.get({ plain: true }) as CustomerEntity);
        } catch (error: any) {
            console.error("Error en getCustomers (repository):", error.message);
            throw error;
        }
    }

    async getCustomersAndCount(cmp_uuid: string, options?: QueryOptions): Promise<{ count: number; rows: CustomerEntity[] } | null> {
        try {
            const whereClause = this.buildWhereClause(cmp_uuid, options);

            const { count, rows } = await SequelizeCustomer.findAndCountAll({
                where: whereClause,
                include: this.defaultInclude,
                distinct: true,
                limit: options?.limit,
                offset: options?.offset,
                order: options?.order ?? [['cus_name', 'ASC']],
                transaction: options?.transaction
            });

            return {
                count,
                rows: rows.map(c => c.get({ plain: true }) as CustomerEntity)
            };
        } catch (error: any) {
            console.error("Error en getCustomersAndCount (repository):", error.message);
            throw error;
        }
    }

    async findCustomerById(cmp_uuid: string, cus_uuid: string, options?: QueryOptions): Promise<CustomerEntity | null> {
        try {
            const customer = await SequelizeCustomer.findOne({
                where: { cmp_uuid, cus_uuid },
                include: this.defaultInclude,
                transaction: options?.transaction
            });
            if (!customer) {
                return null;
            }
            return customer.get({ plain: true }) as CustomerEntity;
        } catch (error: any) {
            console.error("Error en findCustomerById (repository):", error.message);
            throw error;
        }
    }

    async createCustomer(customer: CustomerCreateInput & { prct_uuid: string }, options?: QueryOptions): Promise<CustomerEntity | null> {
        try {
            const created = await SequelizeCustomer.create(customer as any, { transaction: options?.transaction });
            if (!created) {
                return null;
            }
            return await this.findCustomerById(created.cmp_uuid, created.cus_uuid, options);
        } catch (error: any) {
            console.error("Error en createCustomer (repository):", error.message);
            throw error;
        }
    }

    async updateCustomer(cmp_uuid: string, cus_uuid: string, customer: CustomerUpdateData, options?: QueryOptions): Promise<CustomerEntity | null> {
        try {
            const existing = await SequelizeCustomer.findOne({
                where: { cmp_uuid, cus_uuid },
                transaction: options?.transaction
            });
            if (!existing) {
                return null;
            }

            await existing.update(customer as any, { transaction: options?.transaction });
            return await this.findCustomerById(cmp_uuid, cus_uuid, options);
        } catch (error: any) {
            console.error("Error en updateCustomer (repository):", error.message);
            throw error;
        }
    }

    async updateCustomerBalance(cmp_uuid: string, cus_uuid: string, newBalance: number, options?: QueryOptions): Promise<CustomerEntity | null> {
        try {
            const existing = await SequelizeCustomer.findOne({
                where: { cmp_uuid, cus_uuid },
                transaction: options?.transaction
            });
            if (!existing) {
                return null;
            }

            await existing.update({ cus_currentbalance: Number(newBalance) } as any, { transaction: options?.transaction });
            return await this.findCustomerById(cmp_uuid, cus_uuid, options);
        } catch (error: any) {
            console.error("Error en updateCustomerBalance (repository):", error.message);
            throw error;
        }
    }

    async deleteCustomer(cmp_uuid: string, cus_uuid: string, options?: QueryOptions): Promise<CustomerEntity | null> {
        try {
            const existing = await this.findCustomerById(cmp_uuid, cus_uuid, options);
            if (!existing) {
                return null;
            }

            await SequelizeCustomer.destroy({
                where: { cmp_uuid, cus_uuid },
                transaction: options?.transaction
            });
            return existing;
        } catch (error: any) {
            console.error("Error en deleteCustomer (repository):", error.message);
            throw error;
        }
    }
}
