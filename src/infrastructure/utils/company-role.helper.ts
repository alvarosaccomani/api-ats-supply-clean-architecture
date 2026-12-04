import { Request } from "express";
import { SequelizeUserRolCompany } from "../model/user-rol-company/user-rol-company.model";
import { SequelizeRol } from "../model/rol/rol.model";

const DRIVER_ONLY_ROLES = new Set(['DRIVER', 'CHOFER', 'REPARTIDOR']);
const GLOBAL_ADMIN_ROLES = ['superadmin', 'sysadmin', 'root', 'admin', 'SYSADMIN', 'SUPERADMIN', 'ADMIN'];
const SELLER_ROLE_KEYWORDS = ['SELLER', 'VENDEDOR', 'PREVENTA', 'COMERCIAL', 'VENTAS'];
const NON_SELLER_PRIVILEGED_KEYWORDS = ['ADMIN', 'OWNER', 'DUEÑO', 'GERENTE', 'SYSADMIN', 'SUPERADMIN'];
const ADMIN_OWNER_ROLE_KEYWORDS = ['ADMIN', 'OWNER', 'DUEÑO', 'DUENO', 'PROPIETARIO', 'GERENTE', 'SYSADMIN', 'SUPERADMIN', 'ROOT'];

export function getAuthenticatedUserUuid(req: Request): string | null {
    return (req as any).user?.sub || (req as any).user?.usr_uuid || null;
}

async function getCompanyRoleNames(usr_uuid: string, cmp_uuid: string): Promise<string[]> {
    const assignments = await SequelizeUserRolCompany.findAll({
        where: { usr_uuid, cmp_uuid },
        include: [{ model: SequelizeRol, as: 'rol' }]
    });

    return assignments
        .map((entry: any) => entry?.rol?.rol_name || entry?.rol?.dataValues?.rol_name)
        .filter((name: unknown): name is string => typeof name === 'string' && name.trim().length > 0)
        .map((name: string) => name.trim().toUpperCase());
}

async function hasGlobalAdminRole(usr_uuid: string): Promise<boolean> {
    const globalAdmin = await SequelizeUserRolCompany.findOne({
        where: { usr_uuid },
        include: [{
            model: SequelizeRol,
            as: 'rol',
            where: { rol_name: GLOBAL_ADMIN_ROLES }
        }]
    });

    return Boolean(globalAdmin);
}

function isSellerRoleName(upperRoleName: string): boolean {
    const matchesSeller = SELLER_ROLE_KEYWORDS.some((keyword) => upperRoleName.includes(keyword));
    const matchesPrivileged = NON_SELLER_PRIVILEGED_KEYWORDS.some((keyword) => upperRoleName.includes(keyword));
    return matchesSeller && !matchesPrivileged;
}

export async function isDriverOnlyUserInCompany(usr_uuid: string, cmp_uuid: string): Promise<boolean> {
    const roleNames = await getCompanyRoleNames(usr_uuid, cmp_uuid);

    if (roleNames.length === 0) {
        return false;
    }

    const onlyDriverRoles = roleNames.every((name) => DRIVER_ONLY_ROLES.has(name));
    if (!onlyDriverRoles) {
        return false;
    }

    return !(await hasGlobalAdminRole(usr_uuid));
}

export async function isSellerOnlyUserInCompany(usr_uuid: string, cmp_uuid: string): Promise<boolean> {
    const roleNames = await getCompanyRoleNames(usr_uuid, cmp_uuid);

    if (roleNames.length === 0) {
        return false;
    }

    const onlySellerRoles = roleNames.every((name) => isSellerRoleName(name));
    if (!onlySellerRoles) {
        return false;
    }

    return !(await hasGlobalAdminRole(usr_uuid));
}

export async function isAdminOrOwnerInCompany(usr_uuid: string, cmp_uuid: string): Promise<boolean> {
    if (await hasGlobalAdminRole(usr_uuid)) {
        return true;
    }

    const roleNames = await getCompanyRoleNames(usr_uuid, cmp_uuid);
    return roleNames.some((name) => ADMIN_OWNER_ROLE_KEYWORDS.some((keyword) => name.includes(keyword)));
}
