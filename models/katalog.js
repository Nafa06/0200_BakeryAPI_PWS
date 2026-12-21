module.exports = (sequelize, DataTypes) => {
  const Katalog = sequelize.define(
    "Katalog",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      jenis: {
        type: DataTypes.STRING(120),
        allowNull: false,
        unique: true,
      },
      harga_dasar: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 0 },
      },
      waktu_normal: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      kategori_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "katalog",
      timestamps: true,
    }
  );

  Katalog.associate = (models) => {
    Katalog.belongsTo(models.Kategori, {
      foreignKey: "kategori_id",
      as: "kategori",
    });
    Katalog.hasMany(models.Pesanan, {
      foreignKey: "katalog_id",
      as: "pesanan",
    });
  };

  return Katalog;
};