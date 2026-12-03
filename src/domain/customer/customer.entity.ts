import { PriceTierEntity } from "../price-tier/price-tier.entity";

export type CustomerStreetSide = 'IZQUIERDA' | 'DERECHA';

export interface CustomerEntity {
    cmp_uuid: string;
    cus_uuid: string;
    prct_uuid: string;
    cus_name: string;
    cus_address: string;
    cus_phone?: string | null;
    cus_contactname?: string | null;
    cus_notes?: string | null;
    cus_businesshours?: string | null;
    cus_streetside?: CustomerStreetSide | null;
    cus_requiresinvoice: boolean;
    cus_lat?: number | null;
    cus_lng?: number | null;
    cus_hascredit: boolean;
    cus_currentbalance: number;
    cus_active: boolean;
    cus_createdat: Date;
    cus_updatedat: Date;
    priceTier?: PriceTierEntity;
}

export interface CustomerCreateInput {
    cmp_uuid: string;
    cus_uuid?: string;
    prct_uuid?: string;
    cus_name: string;
    cus_address: string;
    cus_phone?: string | null;
    cus_contactname?: string | null;
    cus_notes?: string | null;
    cus_businesshours?: string | null;
    cus_streetside?: CustomerStreetSide | string | null;
    cus_requiresinvoice?: boolean;
    cus_lat?: number | null;
    cus_lng?: number | null;
    cus_hascredit?: boolean;
    cus_currentbalance?: number;
    cus_active?: boolean;
}

export type CustomerUpdateData = Partial<Pick<CustomerEntity,
    'prct_uuid' |
    'cus_name' |
    'cus_address' |
    'cus_phone' |
    'cus_contactname' |
    'cus_notes' |
    'cus_businesshours' |
    'cus_streetside' |
    'cus_requiresinvoice' |
    'cus_lat' |
    'cus_lng' |
    'cus_hascredit' |
    'cus_currentbalance' |
    'cus_active'
>>;
