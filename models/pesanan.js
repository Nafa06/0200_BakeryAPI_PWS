module.exports = (sequelize, DataTypes) => {
  const Pesanan = sequelize.define(
    "Pesanan",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      pelanggan: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      kontak: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      rincian: {
        type: DataTypes.STRING(300),
        allowNull: false,
      },
      deadline: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      estimasi: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 0 },
      },
      status: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: "Menunggu DP",
        validate: {
          isIn: [["Menunggu DP", "Proses Dapur", "Selesai", "Batal"]],
        },
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      katalog_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "pesanan",
      timestamps: true,
    }
  );

  Pesanan.associate = (models) => {
    Pesanan.belongsTo(models.User, {
      foreignKey: "user_id",
      as: "user",
    });
    Pesanan.belongsTo(models.Katalog, {
      foreignKey: "katalog_id",
      as: "katalog",
    });
    Pesanan.belongsToMany(models.BiayaTambahan, {
      through: "pesanan_biaya",
      foreignKey: "pesanan_id",
      otherKey: "biaya_id",
      as: "biayaTambahan",
    });
  };

  return Pesanan;
};