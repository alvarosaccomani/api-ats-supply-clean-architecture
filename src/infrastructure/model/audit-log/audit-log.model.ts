import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../../db/sequelize';
import { AuditLogEntity } from "../../../domain/audit-log/audit-log.entity";
import { SequelizeCompany } from '../company/company.model';
import { SequelizeUser } from '../user/user.model';

export class SequelizeAuditLog extends Model<AuditLogEntity, Partial<AuditLogEntity>> implements AuditLogEntity {
  declare cmp_uuid: string;
  declare audl_uuid: string;
  declare usr_uuid: string | null;
  declare audl_entity: string;
  declare audl_entityuuid: string;
  declare audl_action: string;
  declare audl_summary: string;
  declare audl_before: Record<string, any> | null;
  declare audl_after: Record<string, any> | null;
  declare audl_reason: string | null;
  declare audl_createdat: Date;
  declare audl_updatedat: Date;
}

SequelizeAuditLog.init({
  cmp_uuid: {
    type: DataTypes.STRING(40),
    primaryKey: true,
    allowNull: false
  },
  audl_uuid: {
    type: DataTypes.STRING(40),
    primaryKey: true,
    allowNull: false
  },
  usr_uuid: {
    type: DataTypes.STRING(40),
    allowNull: true
  },
  audl_entity: {
    type: DataTypes.STRING(60),
    allowNull: false
  },
  audl_entityuuid: {
    type: DataTypes.STRING(40),
    allowNull: false
  },
  audl_action: {
    type: DataTypes.STRING(40),
    allowNull: false
  },
  audl_summary: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  audl_before: {
    type: DataTypes.JSONB,
    allowNull: true
  },
  audl_after: {
    type: DataTypes.JSONB,
    allowNull: true
  },
  audl_reason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  audl_createdat: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    allowNull: false
  },
  audl_updatedat: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    allowNull: false
  }
}, {
  sequelize,
  timestamps: true,
  createdAt: 'audl_createdat',
  updatedAt: 'audl_updatedat',
  tableName: 'audl_auditlogs',
  indexes: [
    {
      name: 'idx_audl_entity',
      fields: ['cmp_uuid', 'audl_entity', 'audl_entityuuid']
    },
    {
      name: 'idx_audl_date',
      fields: ['cmp_uuid', 'audl_createdat']
    }
  ]
});

SequelizeAuditLog.belongsTo(SequelizeCompany, {
  foreignKey: 'cmp_uuid',
  targetKey: 'cmp_uuid',
  as: 'company'
});

SequelizeAuditLog.belongsTo(SequelizeUser, {
  foreignKey: 'usr_uuid',
  targetKey: 'usr_uuid',
  as: 'user'
});

if (process.env.NODE_ENV !== "production") {
  SequelizeAuditLog.sync();
}
