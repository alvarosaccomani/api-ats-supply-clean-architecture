import { v4 as uuid } from "uuid";
import moment from "moment";
import { CustomerEntity, CustomerCreateInput, CustomerStreetSide } from "./customer.entity";

export class CustomerValue implements CustomerEntity {
    cmp_uuid: string;
    cus_uuid: string;
    prct_uuid: string;
    cus_name: string;
    cus_address: string;
    cus_phone: string | null;
    cus_contactname: string | null;
    cus_notes: string | null;
    cus_businesshours: string | null;
    cus_streetside: CustomerStreetSide | null;
    cus_requiresinvoice: boolean;
    cus_lat: number | null;
    cus_lng: number | null;
    cus_hascredit: boolean;
    cus_currentbalance: number;
    cus_active: boolean;
    cus_createdat: Date;
    cus_updatedat: Date;

    public static normalizeStreetSide(value?: string | null): CustomerStreetSide | null {
        if (!value) return null;
        const upper = value.trim().toUpperCase();
        if (upper === 'IZQUIERDA' || upper === 'DERECHA') {
            return upper;
        }
        return null;
    }

    constructor({
        cmp_uuid,
        cus_uuid,
        prct_uuid,
        cus_name,
        cus_address,
        cus_phone = null,
        cus_contactname = null,
        cus_notes = null,
        cus_businesshours = null,
        cus_streetside = null,
        cus_requiresinvoice = false,
        cus_lat = null,
        cus_lng = null,
        cus_hascredit = false,
        cus_currentbalance = 0,
        cus_active = true
    }: CustomerCreateInput & { prct_uuid: string }) {
        this.cmp_uuid = cmp_uuid;
        this.cus_uuid = cus_uuid ?? uuid();
        this.prct_uuid = prct_uuid;
        this.cus_name = cus_name.trim();
        this.cus_address = cus_address.trim();
        this.cus_phone = cus_phone ? cus_phone.trim() : null;
        this.cus_contactname = cus_contactname ? cus_contactname.trim() : null;
        this.cus_notes = cus_notes ? cus_notes.trim() : null;
        this.cus_businesshours = cus_businesshours ? cus_businesshours.trim() : null;
        this.cus_streetside = CustomerValue.normalizeStreetSide(cus_streetside);
        this.cus_requiresinvoice = Boolean(cus_requiresinvoice);
        this.cus_lat = cus_lat !== undefined && cus_lat !== null ? Number(cus_lat) : null;
        this.cus_lng = cus_lng !== undefined && cus_lng !== null ? Number(cus_lng) : null;
        this.cus_hascredit = Boolean(cus_hascredit);
        this.cus_currentbalance = Number(cus_currentbalance) || 0;
        this.cus_active = cus_active !== undefined ? Boolean(cus_active) : true;
        this.cus_createdat = moment().toDate();
        this.cus_updatedat = moment().toDate();
    }
}
