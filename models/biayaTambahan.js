module.exports = (sequelize, DataTypes) => {
  const BiayaTambahan = sequelize.define(
    "BiayaTambahan",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      parameter: {
        type: DataTypes.STRING(120),
        allowNull: false,
        unique: true,
      },
      keterangan: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      nominal: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 0 },
      },
    },
    {
      tableName: "biaya_tambahan",
      timestamps: true,
    }
  );

  BiayaTambahan.associate = (models) => {
    BiayaTambahan.belongsToMany(models.Pesanan, {
      through: "pesanan_biaya",
      foreignKey: "biaya_id",
      otherKey: "pesanan_id",
      as: "pesanan",
    });
  };

  return BiayaTambahan;
};