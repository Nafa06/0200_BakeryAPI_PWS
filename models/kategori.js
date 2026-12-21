module.exports = (sequelize, DataTypes) => {
  const Kategori = sequelize.define(
    "Kategori",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      nama: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      deskripsi: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: "kategori",
      timestamps: true,
    }
  );

  Kategori.associate = (models) => {
    Kategori.hasMany(models.Katalog, {
      foreignKey: "kategori_id",
      as: "katalog",
    });
  };

  return Kategori;
};