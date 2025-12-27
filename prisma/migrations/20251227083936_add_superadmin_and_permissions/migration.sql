-- AlterTable
ALTER TABLE `formlink` ADD COLUMN `selectableHostIds` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `host` ADD COLUMN `role` VARCHAR(191) NOT NULL DEFAULT 'host';

-- CreateTable
CREATE TABLE `SuperAdmin` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SuperAdmin_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_HostPermissions` (
    `A` VARCHAR(191) NOT NULL,
    `B` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `_HostPermissions_AB_unique`(`A`, `B`),
    INDEX `_HostPermissions_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `_HostPermissions` ADD CONSTRAINT `_HostPermissions_A_fkey` FOREIGN KEY (`A`) REFERENCES `Host`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_HostPermissions` ADD CONSTRAINT `_HostPermissions_B_fkey` FOREIGN KEY (`B`) REFERENCES `Host`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
