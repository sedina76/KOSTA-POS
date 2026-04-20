/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding: start');

  // Roles
  const roles = [
    { name: 'admin' },
    { name: 'manager' },
    { name: 'cashier' },
    { name: 'inventory' },
  ];

  const createdRoles = [];
  for (const role of roles) {
    const created = await prisma.role.upsert({
      where: { name: role.name },
      update: {},
      create: role,
    });
    createdRoles.push(created);
  }

  // Departments
  const departments = [
    { name: 'Operations' },
    { name: 'Sales' },
    { name: 'Inventory' },
    { name: 'HR' },
  ];

  const createdDepartments = [];
  for (const department of departments) {
    const created = await prisma.department.upsert({
      where: { name: department.name },
      update: {},
      create: department,
    });
    createdDepartments.push(created);
  }

  // Categories
  const categories = [
    { name: 'Beverages' },
    { name: 'Snacks' },
    { name: 'Meals' },
  ];

  const createdCategories = [];
  for (const c of categories) {
    let created = await prisma.category.findFirst({ where: { name: c.name } });
    if (!created) {
      created = await prisma.category.create({ data: c });
    }
    createdCategories.push(created);
  }

  // Suppliers
  const suppliers = [
    { name: 'Acme Supplies', contact: 'acme@example.com' },
    { name: 'Fresh Foods', contact: 'fresh@example.com' },
  ];

  const createdSuppliers = [];
  for (const s of suppliers) {
    let created = await prisma.supplier.findFirst({ where: { name: s.name } });
    if (!created) {
      created = await prisma.supplier.create({ data: s });
    }
    createdSuppliers.push(created);
  }

  // Sample products
  const products = [
    {
      name: 'Coca Cola',
      sku: 'BEV-001',
      price: 1.5,
      cost: 0.8,
      stock: 100,
      categoryId: createdCategories[0].id,
      supplierId: createdSuppliers[0].id,
    },
    {
      name: 'Potato Chips',
      sku: 'SNK-001',
      price: 2.0,
      cost: 1.0,
      stock: 50,
      categoryId: createdCategories[1].id,
      supplierId: createdSuppliers[1].id,
    },
  ];

  for (const p of products) {
    let existing = await prisma.product.findFirst({ where: { sku: p.sku } });
    if (existing) {
      await prisma.product.update({ where: { id: existing.id }, data: p });
    } else {
      await prisma.product.create({ data: p });
    }
  }

  // Sample menu items for cashier POS
  const menuItems = [
    {
      name: 'Coca Cola',
      price: 1.5,
      available: true,
      categoryId: createdCategories.find((category) => category.name === 'Beverages').id,
    },
    {
      name: 'Potato Chips',
      price: 2.0,
      available: true,
      categoryId: createdCategories.find((category) => category.name === 'Snacks').id,
    },
    {
      name: 'Chicken Rice Bowl',
      price: 6.5,
      available: true,
      categoryId: createdCategories.find((category) => category.name === 'Meals').id,
    },
  ];

  for (const item of menuItems) {
    const existing = await prisma.menuItem.findFirst({ where: { name: item.name } });
    if (existing) {
      await prisma.menuItem.update({ where: { id: existing.id }, data: item });
    } else {
      await prisma.menuItem.create({ data: item });
    }
  }

  // Employees
  const employeeSeeds = [
    {
      name: 'Amina Yusuf',
      email: 'amina@kosta.local',
      phone: '+233200000001',
      roleId: createdRoles.find((role) => role.name === 'admin').id,
      departmentId: createdDepartments.find((department) => department.name === 'Operations').id,
      hireDate: new Date('2025-01-10'),
      isActive: true,
    },
    {
      name: 'Kojo Mensah',
      email: 'kojo@kosta.local',
      phone: '+233200000002',
      roleId: createdRoles.find((role) => role.name === 'cashier').id,
      departmentId: createdDepartments.find((department) => department.name === 'Sales').id,
      hireDate: new Date('2025-03-15'),
      isActive: true,
    },
    {
      name: 'Esi Owusu',
      email: 'esi@kosta.local',
      phone: '+233200000003',
      roleId: createdRoles.find((role) => role.name === 'inventory').id,
      departmentId: createdDepartments.find((department) => department.name === 'Inventory').id,
      hireDate: new Date('2025-02-01'),
      isActive: true,
    },
  ];

  for (const employee of employeeSeeds) {
    await prisma.employee.upsert({
      where: { email: employee.email },
      update: employee,
      create: employee,
    });
  }

  console.log('Seeding: done');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
