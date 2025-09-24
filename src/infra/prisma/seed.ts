import { db } from "../libs/db";
import { crypto } from "../libs/crypto";

async function main() {
  console.log("Seeding database...");

  const adminPassword = await crypto.hash("admin123", 12);
  const admin = await db.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      username: "admin",
      password: adminPassword,
      firstName: "Admin",
      lastName: "System",
      profile: {
        create: {
          name: "Administrator",
          permissions: {
            create: [
              { resource: "users", action: "create" },
              { resource: "users", action: "read" },
              { resource: "users", action: "update" },
              { resource: "users", action: "delete" },
              { resource: "teams", action: "create" },
              { resource: "teams", action: "read" },
              { resource: "teams", action: "update" },
              { resource: "teams", action: "delete" },
              { resource: "tasks", action: "create" },
              { resource: "tasks", action: "read" },
              { resource: "tasks", action: "update" },
              { resource: "tasks", action: "delete" },
              { resource: "task_statuses", action: "create" },
              { resource: "task_statuses", action: "read" },
              { resource: "task_statuses", action: "update" },
              { resource: "task_statuses", action: "delete" },
              { resource: "task_priorities", action: "create" },
              { resource: "task_priorities", action: "read" },
              { resource: "task_priorities", action: "update" },
              { resource: "task_priorities", action: "delete" },
              { resource: "comments", action: "create" },
              { resource: "comments", action: "read" },
              { resource: "comments", action: "update" },
              { resource: "comments", action: "delete" },
              { resource: "time_entries", action: "create" },
              { resource: "time_entries", action: "read" },
              { resource: "time_entries", action: "update" },
              { resource: "time_entries", action: "delete" },
            ],
          },
        },
      },
    },
  });

  // Criar status padrão
  const statuses = [
    { name: "A Fazer", color: "#6c757d", order: 1, isDefault: true },
    { name: "Em Progresso", color: "#007bff", order: 2 },
    { name: "Em Revisão", color: "#ffc107", order: 3 },
    { name: "Concluída", color: "#28a745", order: 4 },
    { name: "Cancelada", color: "#dc3545", order: 5 },
  ];

  for (const status of statuses) {
    await db.taskStatus.upsert({
      where: { name: status.name },
      update: {},
      create: status,
    });
  }

  // Criar prioridades padrão
  const priorities = [
    { name: "Baixa", color: "#28a745", level: 1 },
    { name: "Normal", color: "#007bff", level: 2, isDefault: true },
    { name: "Alta", color: "#ffc107", level: 3 },
    { name: "Urgente", color: "#dc3545", level: 4 },
    { name: "Crítica", color: "#6f42c1", level: 5 },
  ];

  for (const priority of priorities) {
    await db.taskPriority.upsert({
      where: { name: priority.name },
      update: {},
      create: priority,
    });
  }

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
