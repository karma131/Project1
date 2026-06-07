-- MySQL dump 10.13  Distrib 8.0.42, for Win64 (x86_64)
--
-- Host: localhost    Database: clinic_db
-- ------------------------------------------------------
-- Server version	8.0.42

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `_prisma_migrations`
--

DROP TABLE IF EXISTS `_prisma_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `checksum` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `logs` text COLLATE utf8mb4_unicode_ci,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `applied_steps_count` int unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_prisma_migrations`
--

LOCK TABLES `_prisma_migrations` WRITE;
/*!40000 ALTER TABLE `_prisma_migrations` DISABLE KEYS */;
INSERT INTO `_prisma_migrations` VALUES ('3c5f754e-6209-44d8-b8b0-a39a042a068d','c485a4a16d2c186439acf9b16a72aaa501a7c53c0756bd83a8d6c2145c833941','2026-06-06 15:27:10.431','20260606000000_add_google_auth',NULL,NULL,'2026-06-06 15:27:09.973',1),('63d6f040-9d6c-4e39-9746-12129221b827','9d7940d81168d6ecbced1998824230b36bdf628a490406a30692351fd82ef5b2','2026-04-29 17:12:47.441','20260429171246_hospital_expansion',NULL,NULL,'2026-04-29 17:12:46.428',1),('901e7190-447c-4f15-a01b-b01127133ba6','6d7aebe274c0db48e763deaf66954c8fde96d11a3878e8e6846524159b934af0','2026-01-21 11:59:19.045','20260121115917_init',NULL,NULL,'2026-01-21 11:59:17.329',1);
/*!40000 ALTER TABLE `_prisma_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admissions`
--

DROP TABLE IF EXISTS `admissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admissions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `patient_profile_id` int NOT NULL,
  `doctor_id` int DEFAULT NULL,
  `department_id` int DEFAULT NULL,
  `bed_id` int DEFAULT NULL,
  `medical_record_id` int DEFAULT NULL,
  `reason` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('REQUESTED','ADMITTED','TRANSFERRED','DISCHARGED','CANCELLED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'REQUESTED',
  `admitted_at` datetime(3) DEFAULT NULL,
  `discharged_at` datetime(3) DEFAULT NULL,
  `discharge_summary` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `admissions_patient_profile_id_idx` (`patient_profile_id`),
  KEY `admissions_doctor_id_idx` (`doctor_id`),
  KEY `admissions_department_id_idx` (`department_id`),
  KEY `admissions_bed_id_idx` (`bed_id`),
  KEY `admissions_medical_record_id_idx` (`medical_record_id`),
  CONSTRAINT `admissions_bed_id_fkey` FOREIGN KEY (`bed_id`) REFERENCES `beds` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `admissions_department_id_fkey` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `admissions_doctor_id_fkey` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `admissions_medical_record_id_fkey` FOREIGN KEY (`medical_record_id`) REFERENCES `medical_records` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `admissions_patient_profile_id_fkey` FOREIGN KEY (`patient_profile_id`) REFERENCES `patient_profiles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admissions`
--

LOCK TABLES `admissions` WRITE;
/*!40000 ALTER TABLE `admissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `admissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ai_chat_sessions`
--

DROP TABLE IF EXISTS `ai_chat_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ai_chat_sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `patient_profile_id` int NOT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `ended_at` datetime(3) DEFAULT NULL,
  `suggested_specialty_id` int DEFAULT NULL,
  `suggested_doctor_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ai_chat_sessions_patient_profile_id_fkey` (`patient_profile_id`),
  KEY `ai_chat_sessions_suggested_specialty_id_fkey` (`suggested_specialty_id`),
  KEY `ai_chat_sessions_suggested_doctor_id_fkey` (`suggested_doctor_id`),
  CONSTRAINT `ai_chat_sessions_patient_profile_id_fkey` FOREIGN KEY (`patient_profile_id`) REFERENCES `patient_profiles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `ai_chat_sessions_suggested_doctor_id_fkey` FOREIGN KEY (`suggested_doctor_id`) REFERENCES `doctors` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `ai_chat_sessions_suggested_specialty_id_fkey` FOREIGN KEY (`suggested_specialty_id`) REFERENCES `specialties` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ai_chat_sessions`
--

LOCK TABLES `ai_chat_sessions` WRITE;
/*!40000 ALTER TABLE `ai_chat_sessions` DISABLE KEYS */;
INSERT INTO `ai_chat_sessions` VALUES (1,1,'2026-01-21 17:24:35.160',NULL,5,4),(2,1,'2026-01-22 09:02:28.067',NULL,1,2),(3,3,'2026-01-22 09:09:19.488',NULL,1,2),(4,9,'2026-01-22 14:12:39.906',NULL,1,2),(5,1,'2026-01-31 05:20:46.245',NULL,5,4),(6,1,'2026-01-31 05:22:47.634',NULL,1,2),(7,1,'2026-01-31 06:35:35.315',NULL,5,4),(8,1,'2026-01-31 06:45:46.539',NULL,1,2),(9,1,'2026-06-02 13:33:25.220',NULL,5,4),(10,1,'2026-06-02 14:10:23.687',NULL,5,4),(11,1,'2026-06-02 14:14:35.227',NULL,1,2),(12,9,'2026-06-06 14:59:08.099',NULL,5,4);
/*!40000 ALTER TABLE `ai_chat_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `appointments`
--

DROP TABLE IF EXISTS `appointments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `appointments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `patient_profile_id` int NOT NULL,
  `dependent_id` int DEFAULT NULL,
  `doctor_id` int NOT NULL,
  `duration_minutes` int NOT NULL DEFAULT '30',
  `clinic_id` int DEFAULT NULL,
  `scheduled_at` datetime(3) NOT NULL,
  `status` enum('PENDING','CONFIRMED','CANCELLED_BY_PATIENT','CANCELLED_BY_DOCTOR','COMPLETED','NO_SHOW') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cancel_reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `rescheduled_from` int DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  `medical_record_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `appointments_patient_profile_id_fkey` (`patient_profile_id`),
  KEY `appointments_dependent_id_fkey` (`dependent_id`),
  KEY `appointments_doctor_id_fkey` (`doctor_id`),
  KEY `appointments_clinic_id_fkey` (`clinic_id`),
  KEY `appointments_medical_record_id_fkey` (`medical_record_id`),
  KEY `appointments_rescheduled_from_fkey` (`rescheduled_from`),
  CONSTRAINT `appointments_clinic_id_fkey` FOREIGN KEY (`clinic_id`) REFERENCES `clinics` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `appointments_dependent_id_fkey` FOREIGN KEY (`dependent_id`) REFERENCES `dependents` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `appointments_doctor_id_fkey` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `appointments_medical_record_id_fkey` FOREIGN KEY (`medical_record_id`) REFERENCES `medical_records` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `appointments_patient_profile_id_fkey` FOREIGN KEY (`patient_profile_id`) REFERENCES `patient_profiles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `appointments_rescheduled_from_fkey` FOREIGN KEY (`rescheduled_from`) REFERENCES `appointments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=142 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `appointments`
--

LOCK TABLES `appointments` WRITE;
/*!40000 ALTER TABLE `appointments` DISABLE KEYS */;
INSERT INTO `appointments` VALUES (1,1,2,7,60,1,'2026-01-31 02:00:00.000','CONFIRMED','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 11:59:56.812','2026-01-21 11:59:56.812',NULL),(2,1,2,7,90,1,'2026-01-22 04:00:00.000','CANCELLED_BY_PATIENT','Khám định kỳ','Bệnh nhân hủy lịch',NULL,'2026-01-21 11:59:56.816','2026-01-22 08:58:02.667',NULL),(3,1,1,7,90,1,'2026-02-03 06:00:00.000','CANCELLED_BY_PATIENT','Ho, sốt nhẹ','Bệnh nhân hủy lịch',NULL,'2026-01-21 11:59:56.818','2026-01-22 09:00:02.638',NULL),(4,1,NULL,3,60,1,'2026-01-03 02:00:00.000','PENDING','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 11:59:56.820','2026-01-21 11:59:56.820',NULL),(5,1,NULL,1,90,1,'2026-01-17 09:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 11:59:56.822','2026-01-21 11:59:56.828',1),(6,1,1,4,60,1,'2026-01-08 03:00:00.000','CANCELLED_BY_DOCTOR','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:56.847','2026-01-21 11:59:56.847',NULL),(7,2,NULL,3,90,1,'2026-01-05 04:00:00.000','CONFIRMED','Đau dạ dày',NULL,NULL,'2026-01-21 11:59:56.849','2026-01-21 11:59:56.849',NULL),(8,2,NULL,6,90,1,'2026-02-07 02:00:00.000','PENDING','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 11:59:56.851','2026-01-21 11:59:56.851',NULL),(9,2,3,2,60,1,'2026-01-09 03:00:00.000','CANCELLED_BY_PATIENT','Khám định kỳ','Hủy lịch',NULL,'2026-01-21 11:59:56.854','2026-01-21 11:59:56.854',NULL),(10,3,4,7,90,1,'2026-02-09 07:00:00.000','CANCELLED_BY_PATIENT','Đau dạ dày','Hủy lịch',NULL,'2026-01-21 11:59:56.857','2026-01-21 11:59:56.857',NULL),(11,3,NULL,6,60,1,'2026-01-31 03:00:00.000','CANCELLED_BY_PATIENT','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:56.860','2026-01-21 11:59:56.860',NULL),(12,3,4,4,60,1,'2026-01-27 08:00:00.000','CONFIRMED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 11:59:56.863','2026-01-21 11:59:56.863',NULL),(13,4,6,1,90,1,'2026-01-05 06:00:00.000','PENDING','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 11:59:56.865','2026-01-21 11:59:56.865',NULL),(14,4,NULL,6,60,1,'2026-01-29 01:00:00.000','CANCELLED_BY_DOCTOR','Dị ứng da, ngứa','Hủy lịch',NULL,'2026-01-21 11:59:56.868','2026-01-21 11:59:56.868',NULL),(15,4,6,5,90,1,'2026-01-25 04:00:00.000','CANCELLED_BY_DOCTOR','Đau đầu, mệt mỏi','Hủy lịch',NULL,'2026-01-21 11:59:56.870','2026-01-21 11:59:56.870',NULL),(16,5,NULL,4,90,1,'2026-01-31 09:00:00.000','PENDING','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 11:59:56.872','2026-01-21 11:59:56.872',NULL),(17,5,NULL,7,60,1,'2026-01-21 04:00:00.000','CANCELLED_BY_DOCTOR','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:56.874','2026-01-21 11:59:56.874',NULL),(18,5,NULL,7,60,1,'2026-01-04 08:00:00.000','NO_SHOW','Khám định kỳ',NULL,NULL,'2026-01-21 11:59:56.876','2026-01-21 11:59:56.876',NULL),(19,5,NULL,4,90,1,'2026-02-06 06:00:00.000','CANCELLED_BY_PATIENT','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:56.878','2026-01-21 11:59:56.878',NULL),(20,6,NULL,2,90,1,'2026-01-04 07:00:00.000','PENDING','Ho, sốt nhẹ',NULL,NULL,'2026-01-21 11:59:56.880','2026-01-21 11:59:56.880',NULL),(21,6,7,4,60,1,'2026-01-11 07:00:00.000','CONFIRMED','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 11:59:56.882','2026-01-21 11:59:56.882',NULL),(22,6,7,1,90,1,'2026-01-15 02:00:00.000','CANCELLED_BY_PATIENT','Ho, sốt nhẹ','Hủy lịch',NULL,'2026-01-21 11:59:56.884','2026-01-21 11:59:56.884',NULL),(23,7,NULL,3,60,1,'2026-01-30 04:00:00.000','CANCELLED_BY_PATIENT','Dị ứng da, ngứa','Hủy lịch',NULL,'2026-01-21 11:59:56.886','2026-01-21 11:59:56.886',NULL),(24,7,NULL,3,60,1,'2026-01-26 02:00:00.000','CANCELLED_BY_PATIENT','Đau dạ dày','Hủy lịch',NULL,'2026-01-21 11:59:56.888','2026-01-21 11:59:56.888',NULL),(25,7,NULL,7,90,1,'2026-01-16 09:00:00.000','COMPLETED','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 11:59:56.890','2026-01-21 11:59:56.894',2),(26,7,NULL,4,90,1,'2026-01-18 02:00:00.000','CONFIRMED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 11:59:56.910','2026-01-21 11:59:56.910',NULL),(27,7,NULL,3,60,1,'2026-01-01 02:00:00.000','PENDING','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 11:59:56.912','2026-01-21 11:59:56.912',NULL),(28,7,NULL,8,90,1,'2026-01-09 07:00:00.000','NO_SHOW','Khám định kỳ',NULL,NULL,'2026-01-21 11:59:56.914','2026-01-21 11:59:56.914',NULL),(29,8,NULL,7,60,1,'2026-02-03 01:00:00.000','CANCELLED_BY_PATIENT','Ho, sốt nhẹ','Hủy lịch',NULL,'2026-01-21 11:59:56.916','2026-01-21 11:59:56.916',NULL),(30,8,NULL,4,60,1,'2026-02-09 01:00:00.000','CONFIRMED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 11:59:56.918','2026-01-21 11:59:56.918',NULL),(31,8,NULL,4,60,1,'2026-01-31 08:00:00.000','CANCELLED_BY_DOCTOR','Dị ứng da, ngứa','Hủy lịch',NULL,'2026-01-21 11:59:56.920','2026-01-21 11:59:56.920',NULL),(32,8,NULL,4,90,1,'2026-01-05 06:00:00.000','COMPLETED','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 11:59:56.922','2026-01-21 11:59:56.926',3),(33,8,NULL,8,60,1,'2026-01-18 09:00:00.000','CANCELLED_BY_DOCTOR','Đau dạ dày','Hủy lịch',NULL,'2026-01-21 11:59:56.937','2026-01-21 11:59:56.937',NULL),(34,9,8,6,60,1,'2026-02-08 04:00:00.000','PENDING','Khám định kỳ',NULL,NULL,'2026-01-21 11:59:56.939','2026-01-21 11:59:56.939',NULL),(35,9,NULL,7,60,1,'2026-02-03 01:00:00.000','PENDING','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 11:59:56.941','2026-01-21 11:59:56.941',NULL),(36,9,8,2,90,1,'2026-01-22 01:00:00.000','CANCELLED_BY_DOCTOR','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:56.943','2026-01-21 11:59:56.943',NULL),(37,9,8,1,60,1,'2026-02-05 01:00:00.000','PENDING','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 11:59:56.945','2026-01-21 11:59:56.945',NULL),(38,9,8,5,60,1,'2026-01-29 04:00:00.000','CANCELLED_BY_PATIENT','Ho, sốt nhẹ','Hủy lịch',NULL,'2026-01-21 11:59:56.947','2026-01-21 11:59:56.947',NULL),(39,9,8,7,90,1,'2026-01-12 07:00:00.000','NO_SHOW','Khám định kỳ',NULL,NULL,'2026-01-21 11:59:56.950','2026-01-21 11:59:56.950',NULL),(40,10,NULL,6,90,1,'2026-01-29 01:00:00.000','PENDING','Ho, sốt nhẹ',NULL,NULL,'2026-01-21 11:59:56.952','2026-01-21 11:59:56.952',NULL),(41,10,NULL,5,60,1,'2026-01-23 08:00:00.000','CONFIRMED','Đau dạ dày',NULL,NULL,'2026-01-21 11:59:56.954','2026-01-21 11:59:56.954',NULL),(42,10,NULL,8,90,1,'2026-01-22 09:00:00.000','CANCELLED_BY_PATIENT','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:56.956','2026-01-21 11:59:56.956',NULL),(43,10,NULL,7,60,1,'2026-02-05 02:00:00.000','CONFIRMED','Đau dạ dày',NULL,NULL,'2026-01-21 11:59:56.958','2026-01-21 11:59:56.958',NULL),(44,10,NULL,8,90,1,'2026-01-08 07:00:00.000','CONFIRMED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 11:59:56.960','2026-01-21 11:59:56.960',NULL),(45,11,NULL,4,60,1,'2026-02-09 03:00:00.000','CANCELLED_BY_PATIENT','Khám định kỳ','Hủy lịch',NULL,'2026-01-21 11:59:56.962','2026-01-21 11:59:56.962',NULL),(46,11,NULL,3,60,1,'2026-01-22 06:00:00.000','CANCELLED_BY_PATIENT','Khám định kỳ','Hủy lịch',NULL,'2026-01-21 11:59:56.964','2026-01-21 11:59:56.964',NULL),(47,11,NULL,8,60,1,'2026-02-09 01:00:00.000','CANCELLED_BY_PATIENT','Khám định kỳ','Hủy lịch',NULL,'2026-01-21 11:59:56.966','2026-01-21 11:59:56.966',NULL),(48,12,NULL,5,90,1,'2026-01-30 04:00:00.000','CANCELLED_BY_DOCTOR','Dị ứng da, ngứa','Hủy lịch',NULL,'2026-01-21 11:59:56.968','2026-01-21 11:59:56.968',NULL),(49,12,NULL,4,60,1,'2026-01-22 01:00:00.000','PENDING','Đau dạ dày',NULL,NULL,'2026-01-21 11:59:56.970','2026-01-21 11:59:56.970',NULL),(50,12,NULL,2,60,1,'2026-01-20 01:00:00.000','CONFIRMED','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 11:59:56.972','2026-01-21 11:59:56.972',NULL),(51,12,NULL,5,90,1,'2026-01-04 01:00:00.000','CANCELLED_BY_PATIENT','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:56.974','2026-01-21 11:59:56.974',NULL),(52,12,NULL,5,60,1,'2026-01-12 02:00:00.000','COMPLETED','Khám định kỳ',NULL,NULL,'2026-01-21 11:59:56.976','2026-01-21 11:59:56.981',4),(53,13,NULL,1,90,1,'2026-02-01 07:00:00.000','CANCELLED_BY_PATIENT','Đau đầu, mệt mỏi','Hủy lịch',NULL,'2026-01-21 11:59:56.991','2026-01-21 11:59:56.991',NULL),(54,13,NULL,6,90,1,'2026-01-22 07:00:00.000','PENDING','Đau dạ dày',NULL,NULL,'2026-01-21 11:59:56.993','2026-01-21 11:59:56.993',NULL),(55,13,NULL,6,90,1,'2026-01-19 04:00:00.000','CANCELLED_BY_PATIENT','Khám định kỳ','Hủy lịch',NULL,'2026-01-21 11:59:56.996','2026-01-21 11:59:56.996',NULL),(56,13,11,5,60,1,'2026-01-05 02:00:00.000','CANCELLED_BY_PATIENT','Dị ứng da, ngứa','Hủy lịch',NULL,'2026-01-21 11:59:56.998','2026-01-21 11:59:56.998',NULL),(57,13,10,7,60,1,'2026-01-12 09:00:00.000','PENDING','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 11:59:57.000','2026-01-21 11:59:57.000',NULL),(58,14,NULL,7,90,1,'2026-01-22 08:00:00.000','PENDING','Khám định kỳ',NULL,NULL,'2026-01-21 11:59:57.002','2026-01-21 11:59:57.002',NULL),(59,14,NULL,6,60,1,'2026-01-15 08:00:00.000','CANCELLED_BY_PATIENT','Ho, sốt nhẹ','Hủy lịch',NULL,'2026-01-21 11:59:57.004','2026-01-21 11:59:57.004',NULL),(60,14,12,8,90,1,'2026-02-01 04:00:00.000','CANCELLED_BY_PATIENT','Ho, sốt nhẹ','Hủy lịch',NULL,'2026-01-21 11:59:57.006','2026-01-21 11:59:57.006',NULL),(61,14,NULL,3,60,1,'2026-01-13 02:00:00.000','CANCELLED_BY_PATIENT','Ho, sốt nhẹ','Hủy lịch',NULL,'2026-01-21 11:59:57.008','2026-01-21 11:59:57.008',NULL),(62,14,NULL,7,90,1,'2026-01-31 08:00:00.000','PENDING','Ho, sốt nhẹ',NULL,NULL,'2026-01-21 11:59:57.010','2026-01-21 11:59:57.010',NULL),(63,15,NULL,4,60,1,'2026-01-06 03:00:00.000','CANCELLED_BY_PATIENT','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:57.012','2026-01-21 11:59:57.012',NULL),(64,15,NULL,8,60,1,'2026-01-02 03:00:00.000','NO_SHOW','Đau dạ dày',NULL,NULL,'2026-01-21 11:59:57.014','2026-01-21 11:59:57.014',NULL),(65,15,NULL,6,60,1,'2026-02-02 07:00:00.000','CONFIRMED','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 11:59:57.016','2026-01-21 11:59:57.016',NULL),(66,15,NULL,3,60,1,'2026-01-28 06:00:00.000','CANCELLED_BY_DOCTOR','Khám định kỳ','Hủy lịch',NULL,'2026-01-21 11:59:57.020','2026-01-21 11:59:57.020',NULL),(67,15,NULL,4,60,1,'2026-01-08 01:00:00.000','PENDING','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 11:59:57.022','2026-01-21 11:59:57.022',NULL),(68,15,NULL,3,90,1,'2026-01-26 01:00:00.000','PENDING','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 11:59:57.024','2026-01-21 11:59:57.024',NULL),(69,16,13,2,90,1,'2026-01-05 08:00:00.000','CANCELLED_BY_PATIENT','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:57.026','2026-01-21 11:59:57.026',NULL),(70,16,13,7,90,1,'2026-01-05 08:00:00.000','CONFIRMED','Đau dạ dày',NULL,NULL,'2026-01-21 11:59:57.028','2026-01-21 11:59:57.028',NULL),(71,16,13,6,60,1,'2026-01-13 06:00:00.000','PENDING','Khám định kỳ',NULL,NULL,'2026-01-21 11:59:57.030','2026-01-21 11:59:57.030',NULL),(72,17,NULL,5,60,1,'2026-01-18 01:00:00.000','NO_SHOW','Ho, sốt nhẹ',NULL,NULL,'2026-01-21 11:59:57.032','2026-01-21 11:59:57.032',NULL),(73,17,NULL,7,90,1,'2026-02-05 02:00:00.000','CONFIRMED','Khám định kỳ',NULL,NULL,'2026-01-21 11:59:57.033','2026-01-21 11:59:57.033',NULL),(74,17,NULL,5,90,1,'2026-01-03 08:00:00.000','CANCELLED_BY_PATIENT','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:57.035','2026-01-21 11:59:57.035',NULL),(75,17,NULL,7,90,1,'2026-01-07 01:00:00.000','CANCELLED_BY_DOCTOR','Khó ngủ, căng thẳng','Hủy lịch',NULL,'2026-01-21 11:59:57.037','2026-01-21 11:59:57.037',NULL),(76,18,NULL,8,60,1,'2026-02-01 03:00:00.000','CONFIRMED','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 11:59:57.039','2026-01-21 11:59:57.039',NULL),(77,18,NULL,8,60,1,'2026-02-09 09:00:00.000','CANCELLED_BY_PATIENT','Ho, sốt nhẹ','Hủy lịch',NULL,'2026-01-21 11:59:57.041','2026-01-21 11:59:57.041',NULL),(78,18,NULL,7,90,1,'2026-02-07 09:00:00.000','PENDING','Ho, sốt nhẹ',NULL,NULL,'2026-01-21 11:59:57.043','2026-01-21 11:59:57.043',NULL),(79,18,NULL,5,90,1,'2026-01-11 01:00:00.000','CANCELLED_BY_DOCTOR','Đau đầu, mệt mỏi','Hủy lịch',NULL,'2026-01-21 11:59:57.046','2026-01-21 11:59:57.046',NULL),(80,18,14,5,60,1,'2026-01-09 02:00:00.000','NO_SHOW','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 11:59:57.053','2026-01-21 11:59:57.053',NULL),(81,18,NULL,1,90,1,'2026-01-22 07:00:00.000','CANCELLED_BY_DOCTOR','Dị ứng da, ngứa','Hủy lịch',NULL,'2026-01-21 11:59:57.055','2026-01-21 11:59:57.055',NULL),(82,19,NULL,6,90,1,'2026-02-04 04:00:00.000','CONFIRMED','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 11:59:57.060','2026-01-21 11:59:57.060',NULL),(83,19,17,8,90,1,'2026-01-13 04:00:00.000','CONFIRMED','Khám định kỳ',NULL,NULL,'2026-01-21 11:59:57.062','2026-01-21 11:59:57.062',NULL),(84,19,17,5,60,1,'2026-02-08 07:00:00.000','CANCELLED_BY_DOCTOR','Khám định kỳ','Hủy lịch',NULL,'2026-01-21 11:59:57.064','2026-01-21 11:59:57.064',NULL),(85,20,NULL,3,90,1,'2026-01-25 03:00:00.000','CONFIRMED','Đau dạ dày',NULL,NULL,'2026-01-21 11:59:57.066','2026-01-21 11:59:57.066',NULL),(86,20,19,3,60,1,'2026-01-21 01:00:00.000','CANCELLED_BY_PATIENT','Đau dạ dày','Hủy lịch',NULL,'2026-01-21 11:59:57.069','2026-01-21 11:59:57.069',NULL),(87,20,NULL,4,90,1,'2026-01-24 06:00:00.000','PENDING','Khám định kỳ',NULL,NULL,'2026-01-21 11:59:57.071','2026-01-21 11:59:57.071',NULL),(88,1,NULL,8,60,1,'2026-01-19 09:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 12:21:04.733','2026-01-21 12:21:04.733',5),(89,1,NULL,6,90,1,'2026-01-02 08:00:00.000','COMPLETED','Khám định kỳ',NULL,NULL,'2026-01-21 12:21:04.774','2026-01-21 12:21:04.774',6),(90,2,NULL,2,60,1,'2026-01-02 04:00:00.000','COMPLETED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 12:21:04.800','2026-01-21 12:21:04.800',7),(91,3,NULL,8,60,1,'2026-01-14 03:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 12:21:04.825','2026-01-21 12:21:04.825',8),(92,3,NULL,3,60,1,'2026-01-06 06:00:00.000','COMPLETED','Khám định kỳ',NULL,NULL,'2026-01-21 12:21:04.850','2026-01-21 12:21:04.850',9),(93,3,NULL,3,90,1,'2026-01-16 08:00:00.000','COMPLETED','Ho, sốt nhẹ',NULL,NULL,'2026-01-21 12:21:04.874','2026-01-21 12:21:04.874',10),(94,4,NULL,1,60,1,'2026-01-13 09:00:00.000','COMPLETED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 12:21:04.898','2026-01-21 12:21:04.898',11),(95,4,NULL,8,90,1,'2026-01-01 03:00:00.000','COMPLETED','Khám định kỳ',NULL,NULL,'2026-01-21 12:21:04.918','2026-01-21 12:21:04.918',12),(96,4,NULL,4,90,1,'2026-01-10 06:00:00.000','COMPLETED','Khám định kỳ',NULL,NULL,'2026-01-21 12:21:04.934','2026-01-21 12:21:04.934',13),(97,5,NULL,8,60,1,'2026-01-10 03:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 12:21:04.963','2026-01-21 12:21:04.963',14),(98,5,NULL,5,60,1,'2026-01-14 02:00:00.000','COMPLETED','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 12:21:04.985','2026-01-21 12:21:04.985',15),(99,6,NULL,1,60,1,'2026-01-19 06:00:00.000','COMPLETED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 12:21:05.016','2026-01-21 12:21:05.016',16),(100,7,NULL,5,90,1,'2026-01-10 04:00:00.000','COMPLETED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 12:21:05.038','2026-01-21 12:21:05.038',17),(101,7,NULL,4,60,1,'2026-01-04 09:00:00.000','COMPLETED','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 12:21:05.062','2026-01-21 12:21:05.062',18),(102,7,NULL,4,90,1,'2026-01-16 08:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 12:21:05.098','2026-01-21 12:21:05.098',19),(103,8,NULL,3,60,1,'2026-01-20 03:00:00.000','COMPLETED','Khám định kỳ',NULL,NULL,'2026-01-21 12:21:05.115','2026-01-21 12:21:05.115',20),(104,8,NULL,3,90,1,'2026-01-06 06:00:00.000','COMPLETED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 12:21:05.141','2026-01-21 12:21:05.141',21),(105,8,NULL,6,60,1,'2026-01-20 01:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 12:21:05.165','2026-01-21 12:21:05.165',22),(106,9,NULL,2,60,1,'2026-01-02 08:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 12:21:05.182','2026-01-21 12:21:05.182',23),(107,9,NULL,6,90,1,'2026-01-18 01:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 12:21:05.201','2026-01-21 12:21:05.201',24),(108,9,NULL,5,90,1,'2026-01-20 09:00:00.000','COMPLETED','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 12:21:05.218','2026-01-21 12:21:05.218',25),(109,10,NULL,5,60,1,'2026-01-11 04:00:00.000','COMPLETED','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 12:21:05.235','2026-01-21 12:21:05.235',26),(110,11,NULL,2,90,1,'2026-01-20 02:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 12:21:05.257','2026-01-21 12:21:05.257',27),(111,12,NULL,3,90,1,'2026-01-07 09:00:00.000','COMPLETED','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 12:21:05.275','2026-01-21 12:21:05.275',28),(112,12,NULL,3,90,1,'2026-01-16 09:00:00.000','COMPLETED','Ho, sốt nhẹ',NULL,NULL,'2026-01-21 12:21:05.301','2026-01-21 12:21:05.301',29),(113,12,NULL,3,90,1,'2026-01-04 03:00:00.000','COMPLETED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 12:21:05.329','2026-01-21 12:21:05.329',30),(114,13,NULL,1,60,1,'2026-01-10 09:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 12:21:05.343','2026-01-21 12:21:05.343',31),(115,13,NULL,1,90,1,'2026-01-20 07:00:00.000','COMPLETED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 12:21:05.364','2026-01-21 12:21:05.364',32),(116,13,NULL,6,90,1,'2026-01-11 06:00:00.000','COMPLETED','Khám định kỳ',NULL,NULL,'2026-01-21 12:21:05.388','2026-01-21 12:21:05.388',33),(117,14,NULL,7,90,1,'2026-01-05 01:00:00.000','COMPLETED','Khám định kỳ',NULL,NULL,'2026-01-21 12:21:05.406','2026-01-21 12:21:05.406',34),(118,15,NULL,8,90,1,'2026-01-11 09:00:00.000','COMPLETED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 12:21:05.433','2026-01-21 12:21:05.433',35),(119,16,NULL,3,90,1,'2026-01-15 07:00:00.000','COMPLETED','Ho, sốt nhẹ',NULL,NULL,'2026-01-21 12:21:05.458','2026-01-21 12:21:05.458',36),(120,16,NULL,7,90,1,'2026-01-12 07:00:00.000','COMPLETED','Đau dạ dày',NULL,NULL,'2026-01-21 12:21:05.479','2026-01-21 12:21:05.479',37),(121,17,NULL,6,60,1,'2026-01-03 01:00:00.000','COMPLETED','Ho, sốt nhẹ',NULL,NULL,'2026-01-21 12:21:05.516','2026-01-21 12:21:05.516',38),(122,18,NULL,5,90,1,'2026-01-05 03:00:00.000','COMPLETED','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 12:21:05.544','2026-01-21 12:21:05.544',39),(123,18,NULL,2,90,1,'2026-01-16 01:00:00.000','COMPLETED','Khám định kỳ',NULL,NULL,'2026-01-21 12:21:05.569','2026-01-21 12:21:05.569',40),(124,18,NULL,8,60,1,'2026-01-10 02:00:00.000','COMPLETED','Đau đầu, mệt mỏi',NULL,NULL,'2026-01-21 12:21:05.589','2026-01-21 12:21:05.589',41),(125,19,NULL,6,90,1,'2026-01-14 08:00:00.000','COMPLETED','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 12:21:05.604','2026-01-21 12:21:05.604',42),(126,19,NULL,3,90,1,'2026-01-09 02:00:00.000','COMPLETED','Ho, sốt nhẹ',NULL,NULL,'2026-01-21 12:21:05.628','2026-01-21 12:21:05.628',43),(127,20,NULL,2,60,1,'2026-01-11 03:00:00.000','COMPLETED','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 12:21:05.642','2026-01-21 12:21:05.642',44),(128,20,NULL,8,60,1,'2026-01-20 01:00:00.000','COMPLETED','Khó ngủ, căng thẳng',NULL,NULL,'2026-01-21 12:21:05.658','2026-01-21 12:21:05.658',45),(129,20,NULL,8,60,1,'2026-01-20 03:00:00.000','COMPLETED','Dị ứng da, ngứa',NULL,NULL,'2026-01-21 12:21:05.689','2026-01-21 12:21:05.689',46),(130,1,NULL,1,60,1,'2026-01-22 09:30:00.000','CANCELLED_BY_PATIENT','Đau ngực vùng trước tim','Bệnh nhân hủy lịch',NULL,'2026-01-22 09:00:31.859','2026-01-22 09:01:26.937',NULL),(131,1,NULL,1,60,1,'2026-01-22 09:30:00.000','COMPLETED','Đau ngực vùng trước tim',NULL,NULL,'2026-01-22 09:03:03.276','2026-01-22 09:06:09.896',NULL),(132,3,NULL,1,60,1,'2026-01-23 04:00:00.000','CONFIRMED','Đau ngực vùng trước tim',NULL,NULL,'2026-01-22 09:09:47.161','2026-01-22 09:12:30.823',NULL),(133,6,NULL,1,60,NULL,'2026-01-30 09:00:00.000','PENDING','Tái khám',NULL,NULL,'2026-01-22 09:13:26.467','2026-01-22 09:13:26.467',16),(134,1,NULL,1,60,1,'2026-02-05 03:00:00.000','PENDING','đau tim',NULL,NULL,'2026-01-31 06:46:18.822','2026-01-31 06:46:18.822',NULL),(135,20,NULL,4,30,NULL,'2026-05-08 03:00:00.000','PENDING','Tái khám',NULL,NULL,'2026-05-07 15:56:43.696','2026-05-07 15:56:43.696',NULL),(136,9,NULL,4,30,1,'2026-05-08 03:30:00.000','CANCELLED_BY_PATIENT','Đau bụng','Bệnh nhân hủy lịch',NULL,'2026-05-07 16:18:19.821','2026-05-07 16:24:10.527',NULL),(137,9,NULL,4,30,1,'2026-05-08 04:00:00.000','CANCELLED_BY_PATIENT','Ho','Bệnh nhân hủy lịch',NULL,'2026-05-07 16:23:36.078','2026-05-07 16:30:24.891',NULL),(138,9,NULL,4,30,1,'2026-05-08 07:30:00.000','PENDING','đau',NULL,NULL,'2026-05-07 16:32:18.100','2026-05-07 16:32:18.100',NULL),(139,8,NULL,4,30,NULL,'2026-05-07 16:32:00.000','PENDING','đau bụng',NULL,NULL,'2026-05-07 16:33:12.617','2026-05-07 16:33:12.617',NULL),(140,9,NULL,4,30,1,'2026-06-08 02:00:00.000','CANCELLED_BY_DOCTOR','đau bụng',NULL,NULL,'2026-06-06 14:58:34.999','2026-06-06 15:06:21.011',NULL),(141,9,NULL,4,30,1,'2026-06-10 02:00:00.000','PENDING','Triệu chứng: đau bụng',NULL,NULL,'2026-06-06 14:59:27.910','2026-06-06 14:59:27.910',NULL);
/*!40000 ALTER TABLE `appointments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `beds`
--

DROP TABLE IF EXISTS `beds`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `beds` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `code` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('AVAILABLE','OCCUPIED','CLEANING','MAINTENANCE','RESERVED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'AVAILABLE',
  `note` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `beds_room_id_code_key` (`room_id`,`code`),
  KEY `beds_room_id_idx` (`room_id`),
  CONSTRAINT `beds_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `beds`
--

LOCK TABLES `beds` WRITE;
/*!40000 ALTER TABLE `beds` DISABLE KEYS */;
/*!40000 ALTER TABLE `beds` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `clinics`
--

DROP TABLE IF EXISTS `clinics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `clinics` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `clinics`
--

LOCK TABLES `clinics` WRITE;
/*!40000 ALTER TABLE `clinics` DISABLE KEYS */;
INSERT INTO `clinics` VALUES (1,'Anna Hospital','123 Nguyễn Trãi, Hà Nội','0901234567','Bệnh viện Anna - chăm sóc sức khỏe toàn diện.');
/*!40000 ALTER TABLE `clinics` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `departments`
--

DROP TABLE IF EXISTS `departments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `departments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `departments`
--

LOCK TABLES `departments` WRITE;
/*!40000 ALTER TABLE `departments` DISABLE KEYS */;
/*!40000 ALTER TABLE `departments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dependents`
--

DROP TABLE IF EXISTS `dependents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `dependents` (
  `id` int NOT NULL AUTO_INCREMENT,
  `patient_id` int NOT NULL,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `dob` date DEFAULT NULL,
  `gender` enum('MALE','FEMALE','OTHER') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `relationship` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `note` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `dependents_patient_id_fkey` (`patient_id`),
  CONSTRAINT `dependents_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patient_profiles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dependents`
--

LOCK TABLES `dependents` WRITE;
/*!40000 ALTER TABLE `dependents` DISABLE KEYS */;
INSERT INTO `dependents` VALUES (1,1,'Người phụ thuộc 1 - Nguyễn Minh Anh','2020-12-20','OTHER','Mẹ',NULL),(2,1,'Người phụ thuộc 2 - Nguyễn Minh Anh','2013-11-03','FEMALE','Chồng',NULL),(3,2,'Người phụ thuộc 1 - Trần Đức Minh','2019-08-24','MALE','Chồng',NULL),(4,3,'Người phụ thuộc 1 - Phạm Thu Hà','2017-12-01','FEMALE','Chồng',NULL),(5,3,'Người phụ thuộc 2 - Phạm Thu Hà','2014-03-09','FEMALE','Chồng',NULL),(6,4,'Người phụ thuộc 1 - Lê Hoàng Nam','2018-04-21','MALE','Vợ',NULL),(7,6,'Người phụ thuộc 1 - Đặng Gia Bảo','2011-02-05','FEMALE','Chồng',NULL),(8,9,'Người phụ thuộc 1 - Ngô Thùy Dương','2013-06-16','MALE','Bố',NULL),(9,10,'Người phụ thuộc 1 - Đỗ Khánh An','2012-04-15','FEMALE','Bố',NULL),(10,13,'Người phụ thuộc 1 - Phạm Hải Yến','2010-11-13','FEMALE','Vợ',NULL),(11,13,'Người phụ thuộc 2 - Phạm Hải Yến','2019-10-07','OTHER','Con',NULL),(12,14,'Người phụ thuộc 1 - Lê Thanh Tùng','2020-03-04','FEMALE','Chồng',NULL),(13,16,'Người phụ thuộc 1 - Đặng Đức Anh','2011-02-17','MALE','Mẹ',NULL),(14,18,'Người phụ thuộc 1 - Bùi Thu Trang','2015-01-13','MALE','Bố',NULL),(15,18,'Người phụ thuộc 2 - Bùi Thu Trang','2018-05-11','MALE','Người thân',NULL),(16,19,'Người phụ thuộc 1 - Ngô Minh Khôi','2014-02-18','FEMALE','Con',NULL),(17,19,'Người phụ thuộc 2 - Ngô Minh Khôi','2011-11-09','FEMALE','Vợ',NULL),(18,20,'Người phụ thuộc 1 - Đỗ Ngọc Bích','2011-02-11','FEMALE','Chồng',NULL),(19,20,'Người phụ thuộc 2 - Đỗ Ngọc Bích','2017-08-19','OTHER','Vợ',NULL);
/*!40000 ALTER TABLE `dependents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `doctor_working_slots`
--

DROP TABLE IF EXISTS `doctor_working_slots`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `doctor_working_slots` (
  `id` int NOT NULL AUTO_INCREMENT,
  `doctor_id` int NOT NULL,
  `day_of_week` tinyint NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `slot_minutes` int NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  KEY `doctor_working_slots_doctor_id_fkey` (`doctor_id`),
  CONSTRAINT `doctor_working_slots_doctor_id_fkey` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=81 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `doctor_working_slots`
--

LOCK TABLES `doctor_working_slots` WRITE;
/*!40000 ALTER TABLE `doctor_working_slots` DISABLE KEYS */;
INSERT INTO `doctor_working_slots` VALUES (1,1,1,'08:00:00','12:00:00',30,1),(2,1,1,'13:30:00','17:30:00',30,1),(3,1,2,'08:00:00','12:00:00',30,1),(4,1,2,'13:30:00','17:30:00',30,1),(5,1,3,'08:00:00','12:00:00',30,1),(6,1,3,'13:30:00','17:30:00',30,1),(7,1,4,'08:00:00','12:00:00',30,1),(8,1,4,'13:30:00','17:30:00',30,1),(9,1,5,'08:00:00','12:00:00',30,1),(10,1,5,'13:30:00','17:30:00',30,1),(11,2,1,'08:00:00','12:00:00',30,1),(12,2,1,'13:30:00','17:30:00',30,1),(13,2,2,'08:00:00','12:00:00',30,1),(14,2,2,'13:30:00','17:30:00',30,1),(15,2,3,'08:00:00','12:00:00',30,1),(16,2,3,'13:30:00','17:30:00',30,1),(17,2,4,'08:00:00','12:00:00',30,1),(18,2,4,'13:30:00','17:30:00',30,1),(19,2,5,'08:00:00','12:00:00',30,1),(20,2,5,'13:30:00','17:30:00',30,1),(21,3,1,'08:00:00','12:00:00',30,1),(22,3,1,'13:30:00','17:30:00',30,1),(23,3,2,'08:00:00','12:00:00',30,1),(24,3,2,'13:30:00','17:30:00',30,1),(25,3,3,'08:00:00','12:00:00',30,1),(26,3,3,'13:30:00','17:30:00',30,1),(27,3,4,'08:00:00','12:00:00',30,1),(28,3,4,'13:30:00','17:30:00',30,1),(29,3,5,'08:00:00','12:00:00',30,1),(30,3,5,'13:30:00','17:30:00',30,1),(31,4,1,'08:00:00','12:00:00',30,1),(32,4,1,'13:30:00','17:30:00',30,1),(33,4,2,'08:00:00','12:00:00',30,1),(34,4,2,'13:30:00','17:30:00',30,1),(35,4,3,'08:00:00','12:00:00',30,1),(36,4,3,'13:30:00','17:30:00',30,1),(37,4,4,'08:00:00','12:00:00',30,1),(38,4,4,'13:30:00','17:30:00',30,1),(39,4,5,'08:00:00','12:00:00',30,1),(40,4,5,'13:30:00','17:30:00',30,1),(41,5,1,'08:00:00','12:00:00',30,1),(42,5,1,'13:30:00','17:30:00',30,1),(43,5,2,'08:00:00','12:00:00',30,1),(44,5,2,'13:30:00','17:30:00',30,1),(45,5,3,'08:00:00','12:00:00',30,1),(46,5,3,'13:30:00','17:30:00',30,1),(47,5,4,'08:00:00','12:00:00',30,1),(48,5,4,'13:30:00','17:30:00',30,1),(49,5,5,'08:00:00','12:00:00',30,1),(50,5,5,'13:30:00','17:30:00',30,1),(51,6,1,'08:00:00','12:00:00',30,1),(52,6,1,'13:30:00','17:30:00',30,1),(53,6,2,'08:00:00','12:00:00',30,1),(54,6,2,'13:30:00','17:30:00',30,1),(55,6,3,'08:00:00','12:00:00',30,1),(56,6,3,'13:30:00','17:30:00',30,1),(57,6,4,'08:00:00','12:00:00',30,1),(58,6,4,'13:30:00','17:30:00',30,1),(59,6,5,'08:00:00','12:00:00',30,1),(60,6,5,'13:30:00','17:30:00',30,1),(61,7,1,'08:00:00','12:00:00',30,1),(62,7,1,'13:30:00','17:30:00',30,1),(63,7,2,'08:00:00','12:00:00',30,1),(64,7,2,'13:30:00','17:30:00',30,1),(65,7,3,'08:00:00','12:00:00',30,1),(66,7,3,'13:30:00','17:30:00',30,1),(67,7,4,'08:00:00','12:00:00',30,1),(68,7,4,'13:30:00','17:30:00',30,1),(69,7,5,'08:00:00','12:00:00',30,1),(70,7,5,'13:30:00','17:30:00',30,1),(71,8,1,'08:00:00','12:00:00',30,1),(72,8,1,'13:30:00','17:30:00',30,1),(73,8,2,'08:00:00','12:00:00',30,1),(74,8,2,'13:30:00','17:30:00',30,1),(75,8,3,'08:00:00','12:00:00',30,1),(76,8,3,'13:30:00','17:30:00',30,1),(77,8,4,'08:00:00','12:00:00',30,1),(78,8,4,'13:30:00','17:30:00',30,1),(79,8,5,'08:00:00','12:00:00',30,1),(80,8,5,'13:30:00','17:30:00',30,1);
/*!40000 ALTER TABLE `doctor_working_slots` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `doctors`
--

DROP TABLE IF EXISTS `doctors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `doctors` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `clinic_id` int DEFAULT NULL,
  `specialty_id` int DEFAULT NULL,
  `bio` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `experience_years` int DEFAULT NULL,
  `avg_rating` decimal(3,2) NOT NULL DEFAULT '0.00',
  `rating_count` int NOT NULL DEFAULT '0',
  `degree` enum('BS','CKI','CKII','MS','PHD','ASSOC_PROF','PROF') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `department_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `doctors_user_id_key` (`user_id`),
  KEY `doctors_clinic_id_fkey` (`clinic_id`),
  KEY `doctors_specialty_id_fkey` (`specialty_id`),
  KEY `doctors_department_id_fkey` (`department_id`),
  CONSTRAINT `doctors_clinic_id_fkey` FOREIGN KEY (`clinic_id`) REFERENCES `clinics` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `doctors_department_id_fkey` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `doctors_specialty_id_fkey` FOREIGN KEY (`specialty_id`) REFERENCES `specialties` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `doctors_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `doctors`
--

LOCK TABLES `doctors` WRITE;
/*!40000 ALTER TABLE `doctors` DISABLE KEYS */;
INSERT INTO `doctors` VALUES (1,2,NULL,1,'Bác sĩ tim mạch với hơn 10 năm kinh nghiệm điều trị suy tim và tăng huyết áp.',10,3.50,4,'PHD',NULL),(2,3,1,1,'Chuyên theo dõi tăng huyết áp và rối loạn nhịp tim.',8,4.50,2,'CKII',NULL),(3,4,1,5,'Bác sĩ nội tổng hợp, chuyên điều trị các bệnh lý mãn tính.',7,3.83,6,'MS',NULL),(4,5,1,5,'Khám nội tổng quát và quản lý bệnh lý chuyển hóa.',5,4.33,3,'BS',NULL),(5,6,1,3,'Bác sĩ da liễu, chuyên điều trị mụn, nám, sẹo và trẻ hóa da.',6,5.00,3,'BS',NULL),(6,7,1,3,'Chuyên tư vấn chăm sóc da và điều trị viêm da cơ địa.',4,3.50,2,'ASSOC_PROF',NULL),(7,8,1,2,'Bác sĩ nhi khoa, theo dõi sức khỏe và dinh dưỡng trẻ em.',9,4.00,3,'CKI',NULL),(8,9,1,4,'Khám và điều trị viêm xoang, viêm họng, tai giữa.',6,4.25,4,'CKI',NULL);
/*!40000 ALTER TABLE `doctors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feedbacks`
--

DROP TABLE IF EXISTS `feedbacks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feedbacks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `appointment_id` int NOT NULL,
  `patient_profile_id` int NOT NULL,
  `doctor_id` int NOT NULL,
  `rating` int NOT NULL,
  `comment` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `feedbacks_appointment_id_key` (`appointment_id`),
  KEY `feedbacks_patient_profile_id_fkey` (`patient_profile_id`),
  KEY `feedbacks_doctor_id_fkey` (`doctor_id`),
  CONSTRAINT `feedbacks_appointment_id_fkey` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `feedbacks_doctor_id_fkey` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `feedbacks_patient_profile_id_fkey` FOREIGN KEY (`patient_profile_id`) REFERENCES `patient_profiles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feedbacks`
--

LOCK TABLES `feedbacks` WRITE;
/*!40000 ALTER TABLE `feedbacks` DISABLE KEYS */;
INSERT INTO `feedbacks` VALUES (1,5,1,1,3,'Cần chờ hơi lâu nhưng ổn.','2026-01-21 11:59:56.844'),(2,25,7,7,4,'Bác sĩ tư vấn kỹ, dễ hiểu.','2026-01-21 11:59:56.908'),(3,32,8,4,5,'Cần chờ hơi lâu nhưng ổn.','2026-01-21 11:59:56.935'),(4,90,2,2,4,'Thái độ tốt, khám nhanh gọn.','2026-01-21 12:21:04.819'),(5,92,3,3,4,'Bác sĩ tư vấn kỹ, dễ hiểu.','2026-01-21 12:21:04.869'),(6,93,3,3,4,'Cần chờ hơi lâu nhưng ổn.','2026-01-21 12:21:04.894'),(7,95,4,8,3,'Bác sĩ tư vấn kỹ, dễ hiểu.','2026-01-21 12:21:04.929'),(8,96,4,4,4,'Hài lòng với dịch vụ.','2026-01-21 12:21:04.957'),(9,97,5,8,5,'Hài lòng với dịch vụ.','2026-01-21 12:21:04.980'),(10,98,5,5,5,'Bác sĩ tư vấn kỹ, dễ hiểu.','2026-01-21 12:21:05.011'),(11,99,6,1,5,'Thái độ tốt, khám nhanh gọn.','2026-01-21 12:21:05.033'),(12,101,7,4,4,'Cần chờ hơi lâu nhưng ổn.','2026-01-21 12:21:05.090'),(13,103,8,3,3,'Bác sĩ tư vấn kỹ, dễ hiểu.','2026-01-21 12:21:05.135'),(14,106,9,2,5,'Cần chờ hơi lâu nhưng ổn.','2026-01-21 12:21:05.196'),(15,108,9,5,5,'Bác sĩ tư vấn kỹ, dễ hiểu.','2026-01-21 12:21:05.229'),(16,109,10,5,5,'Bác sĩ tư vấn kỹ, dễ hiểu.','2026-01-21 12:21:05.253'),(17,111,12,3,5,'Hài lòng với dịch vụ.','2026-01-21 12:21:05.297'),(18,112,12,3,4,'Cần chờ hơi lâu nhưng ổn.','2026-01-21 12:21:05.324'),(19,114,13,1,3,'Thái độ tốt, khám nhanh gọn.','2026-01-21 12:21:05.360'),(20,115,13,1,3,'Hài lòng với dịch vụ.','2026-01-21 12:21:05.383'),(21,117,14,7,3,'Bác sĩ tư vấn kỹ, dễ hiểu.','2026-01-21 12:21:05.429'),(22,119,16,3,3,'Bác sĩ tư vấn kỹ, dễ hiểu.','2026-01-21 12:21:05.474'),(23,120,16,7,5,'Bác sĩ tư vấn kỹ, dễ hiểu.','2026-01-21 12:21:05.509'),(24,121,17,6,4,'Thái độ tốt, khám nhanh gọn.','2026-01-21 12:21:05.539'),(25,124,18,8,4,'Cần chờ hơi lâu nhưng ổn.','2026-01-21 12:21:05.600'),(26,125,19,6,3,'Thái độ tốt, khám nhanh gọn.','2026-01-21 12:21:05.623'),(27,128,20,8,5,'Cần chờ hơi lâu nhưng ổn.','2026-01-21 12:21:05.684'),(28,88,1,8,4,'Thái độ bác sĩ oke, tận tình','2026-01-22 09:01:11.793'),(29,89,1,6,5,'Nhiệt tình','2026-01-22 09:03:26.144'),(30,91,3,8,5,'Phục vụ tốt nhiệt tình','2026-01-22 09:10:13.586');
/*!40000 ALTER TABLE `feedbacks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `insurance_plans`
--

DROP TABLE IF EXISTS `insurance_plans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `insurance_plans` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `coverage_rate` decimal(5,2) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `insurance_plans`
--

LOCK TABLES `insurance_plans` WRITE;
/*!40000 ALTER TABLE `insurance_plans` DISABLE KEYS */;
/*!40000 ALTER TABLE `insurance_plans` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medical_record_services`
--

DROP TABLE IF EXISTS `medical_record_services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_record_services` (
  `id` int NOT NULL AUTO_INCREMENT,
  `medical_record_id` int NOT NULL,
  `service_id` int NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `line_total` decimal(12,2) NOT NULL,
  `note` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `medical_record_services_medical_record_id_service_id_key` (`medical_record_id`,`service_id`),
  KEY `medical_record_services_medical_record_id_idx` (`medical_record_id`),
  KEY `medical_record_services_service_id_idx` (`service_id`),
  CONSTRAINT `medical_record_services_medical_record_id_fkey` FOREIGN KEY (`medical_record_id`) REFERENCES `medical_records` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `medical_record_services_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=76 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medical_record_services`
--

LOCK TABLES `medical_record_services` WRITE;
/*!40000 ALTER TABLE `medical_record_services` DISABLE KEYS */;
INSERT INTO `medical_record_services` VALUES (1,1,3,150000.00,2,300000.00,NULL,'2026-01-21 11:59:56.833','2026-01-21 11:59:56.833'),(2,1,2,450000.00,2,900000.00,NULL,'2026-01-21 11:59:56.837','2026-01-21 11:59:56.837'),(3,2,6,280000.00,1,280000.00,NULL,'2026-01-21 11:59:56.897','2026-01-21 11:59:56.897'),(4,3,4,250000.00,2,500000.00,NULL,'2026-01-21 11:59:56.929','2026-01-21 11:59:56.929'),(5,4,7,350000.00,2,700000.00,NULL,'2026-01-21 11:59:56.983','2026-01-21 11:59:56.983'),(6,4,6,280000.00,2,560000.00,NULL,'2026-01-21 11:59:56.985','2026-01-21 11:59:56.985'),(7,5,7,350000.00,1,350000.00,NULL,'2026-01-21 12:21:04.742','2026-01-21 12:21:04.742'),(8,6,7,350000.00,1,350000.00,NULL,'2026-01-21 12:21:04.778','2026-01-21 12:21:04.778'),(9,7,1,300000.00,2,600000.00,NULL,'2026-01-21 12:21:04.803','2026-01-21 12:21:04.803'),(10,8,2,450000.00,1,450000.00,NULL,'2026-01-21 12:21:04.828','2026-01-21 12:21:04.828'),(11,8,8,220000.00,1,220000.00,NULL,'2026-01-21 12:21:04.830','2026-01-21 12:21:04.830'),(12,8,4,250000.00,1,250000.00,NULL,'2026-01-21 12:21:04.833','2026-01-21 12:21:04.833'),(13,9,5,200000.00,1,200000.00,NULL,'2026-01-21 12:21:04.852','2026-01-21 12:21:04.852'),(14,10,5,200000.00,2,400000.00,NULL,'2026-01-21 12:21:04.877','2026-01-21 12:21:04.877'),(15,11,3,150000.00,1,150000.00,NULL,'2026-01-21 12:21:04.901','2026-01-21 12:21:04.901'),(16,11,1,300000.00,1,300000.00,NULL,'2026-01-21 12:21:04.903','2026-01-21 12:21:04.903'),(17,12,6,280000.00,2,560000.00,NULL,'2026-01-21 12:21:04.920','2026-01-21 12:21:04.920'),(18,13,5,200000.00,1,200000.00,NULL,'2026-01-21 12:21:04.937','2026-01-21 12:21:04.937'),(19,13,4,250000.00,1,250000.00,NULL,'2026-01-21 12:21:04.940','2026-01-21 12:21:04.940'),(20,14,1,300000.00,1,300000.00,NULL,'2026-01-21 12:21:04.967','2026-01-21 12:21:04.967'),(21,14,5,200000.00,1,200000.00,NULL,'2026-01-21 12:21:04.969','2026-01-21 12:21:04.969'),(22,15,7,350000.00,2,700000.00,NULL,'2026-01-21 12:21:04.988','2026-01-21 12:21:04.988'),(23,15,6,280000.00,2,560000.00,NULL,'2026-01-21 12:21:04.991','2026-01-21 12:21:04.991'),(24,16,2,450000.00,2,900000.00,NULL,'2026-01-21 12:21:05.019','2026-01-21 12:21:05.019'),(25,16,3,150000.00,2,300000.00,NULL,'2026-01-21 12:21:05.022','2026-01-21 12:21:05.022'),(26,17,6,280000.00,2,560000.00,NULL,'2026-01-21 12:21:05.040','2026-01-21 12:21:05.040'),(27,18,4,250000.00,2,500000.00,NULL,'2026-01-21 12:21:05.067','2026-01-21 12:21:05.067'),(28,19,5,200000.00,1,200000.00,NULL,'2026-01-21 12:21:05.101','2026-01-21 12:21:05.101'),(29,20,5,200000.00,1,200000.00,NULL,'2026-01-21 12:21:05.118','2026-01-21 12:21:05.118'),(30,20,4,250000.00,2,500000.00,NULL,'2026-01-21 12:21:05.121','2026-01-21 12:21:05.121'),(31,21,4,250000.00,1,250000.00,NULL,'2026-01-21 12:21:05.145','2026-01-21 12:21:05.145'),(32,22,7,350000.00,2,700000.00,NULL,'2026-01-21 12:21:05.169','2026-01-21 12:21:05.169'),(33,23,1,300000.00,2,600000.00,NULL,'2026-01-21 12:21:05.185','2026-01-21 12:21:05.185'),(34,23,2,450000.00,1,450000.00,NULL,'2026-01-21 12:21:05.187','2026-01-21 12:21:05.187'),(35,24,6,280000.00,1,280000.00,NULL,'2026-01-21 12:21:05.204','2026-01-21 12:21:05.204'),(36,25,6,280000.00,2,560000.00,NULL,'2026-01-21 12:21:05.221','2026-01-21 12:21:05.221'),(37,26,6,280000.00,2,560000.00,NULL,'2026-01-21 12:21:05.237','2026-01-21 12:21:05.237'),(38,26,7,350000.00,1,350000.00,NULL,'2026-01-21 12:21:05.240','2026-01-21 12:21:05.240'),(39,27,1,300000.00,2,600000.00,NULL,'2026-01-21 12:21:05.260','2026-01-21 12:21:05.260'),(40,28,4,250000.00,2,500000.00,NULL,'2026-01-21 12:21:05.279','2026-01-21 12:21:05.279'),(41,28,5,200000.00,2,400000.00,NULL,'2026-01-21 12:21:05.282','2026-01-21 12:21:05.282'),(42,29,5,200000.00,1,200000.00,NULL,'2026-01-21 12:21:05.304','2026-01-21 12:21:05.304'),(43,29,4,250000.00,1,250000.00,NULL,'2026-01-21 12:21:05.306','2026-01-21 12:21:05.306'),(44,30,4,250000.00,1,250000.00,NULL,'2026-01-21 12:21:05.332','2026-01-21 12:21:05.332'),(45,31,3,150000.00,1,150000.00,NULL,'2026-01-21 12:21:05.346','2026-01-21 12:21:05.346'),(46,31,1,300000.00,1,300000.00,NULL,'2026-01-21 12:21:05.348','2026-01-21 12:21:05.348'),(47,32,1,300000.00,2,600000.00,NULL,'2026-01-21 12:21:05.367','2026-01-21 12:21:05.367'),(48,32,2,450000.00,1,450000.00,NULL,'2026-01-21 12:21:05.369','2026-01-21 12:21:05.369'),(49,32,3,150000.00,3,450000.00,NULL,'2026-01-21 12:21:05.373','2026-01-22 09:12:51.277'),(50,33,7,350000.00,1,350000.00,NULL,'2026-01-21 12:21:05.390','2026-01-21 12:21:05.390'),(51,34,8,220000.00,1,220000.00,NULL,'2026-01-21 12:21:05.409','2026-01-21 12:21:05.409'),(52,34,9,240000.00,2,480000.00,NULL,'2026-01-21 12:21:05.411','2026-01-21 12:21:05.411'),(53,34,7,350000.00,1,350000.00,NULL,'2026-01-21 12:21:05.414','2026-01-21 12:21:05.414'),(54,35,9,240000.00,2,480000.00,NULL,'2026-01-21 12:21:05.436','2026-01-21 12:21:05.436'),(55,35,6,280000.00,2,560000.00,NULL,'2026-01-21 12:21:05.439','2026-01-21 12:21:05.439'),(56,35,4,250000.00,1,250000.00,NULL,'2026-01-21 12:21:05.441','2026-01-21 12:21:05.441'),(57,36,5,200000.00,1,200000.00,NULL,'2026-01-21 12:21:05.461','2026-01-21 12:21:05.461'),(58,37,5,200000.00,1,200000.00,NULL,'2026-01-21 12:21:05.481','2026-01-21 12:21:05.481'),(59,37,4,250000.00,1,250000.00,NULL,'2026-01-21 12:21:05.484','2026-01-21 12:21:05.484'),(60,37,1,300000.00,1,300000.00,NULL,'2026-01-21 12:21:05.486','2026-01-21 12:21:05.486'),(61,38,7,350000.00,2,700000.00,NULL,'2026-01-21 12:21:05.520','2026-01-21 12:21:05.520'),(62,39,7,350000.00,1,350000.00,NULL,'2026-01-21 12:21:05.547','2026-01-21 12:21:05.547'),(63,39,6,280000.00,1,280000.00,NULL,'2026-01-21 12:21:05.550','2026-01-21 12:21:05.550'),(64,40,2,450000.00,1,450000.00,NULL,'2026-01-21 12:21:05.571','2026-01-21 12:21:05.571'),(65,40,1,300000.00,1,300000.00,NULL,'2026-01-21 12:21:05.574','2026-01-21 12:21:05.574'),(66,40,3,150000.00,2,300000.00,NULL,'2026-01-21 12:21:05.577','2026-01-21 12:21:05.577'),(67,41,3,150000.00,1,150000.00,NULL,'2026-01-21 12:21:05.592','2026-01-21 12:21:05.592'),(68,42,6,280000.00,1,280000.00,NULL,'2026-01-21 12:21:05.607','2026-01-21 12:21:05.607'),(69,42,7,350000.00,1,350000.00,NULL,'2026-01-21 12:21:05.610','2026-01-21 12:21:05.610'),(70,43,5,200000.00,1,200000.00,NULL,'2026-01-21 12:21:05.631','2026-01-21 12:21:05.631'),(71,44,3,150000.00,1,150000.00,NULL,'2026-01-21 12:21:05.645','2026-01-21 12:21:05.645'),(72,45,8,220000.00,1,220000.00,NULL,'2026-01-21 12:21:05.660','2026-01-21 12:21:05.660'),(73,45,9,240000.00,1,240000.00,NULL,'2026-01-21 12:21:05.663','2026-01-21 12:21:05.663'),(74,45,1,300000.00,2,600000.00,NULL,'2026-01-21 12:21:05.665','2026-01-21 12:21:05.665'),(75,46,2,450000.00,2,900000.00,NULL,'2026-01-21 12:21:05.693','2026-01-21 12:21:05.693');
/*!40000 ALTER TABLE `medical_record_services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medical_records`
--

DROP TABLE IF EXISTS `medical_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `patient_profile_id` int NOT NULL,
  `doctor_id` int NOT NULL,
  `diagnosis` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `treatment_plan` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `note` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `followup_date` date DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `total_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `paid_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  PRIMARY KEY (`id`),
  KEY `medical_records_patient_profile_id_fkey` (`patient_profile_id`),
  KEY `medical_records_doctor_id_fkey` (`doctor_id`),
  CONSTRAINT `medical_records_doctor_id_fkey` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `medical_records_patient_profile_id_fkey` FOREIGN KEY (`patient_profile_id`) REFERENCES `patient_profiles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=47 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medical_records`
--

LOCK TABLES `medical_records` WRITE;
/*!40000 ALTER TABLE `medical_records` DISABLE KEYS */;
INSERT INTO `medical_records` VALUES (1,1,1,'Cảm cúm','Điều chỉnh chế độ ăn + luyện tập nhẹ',NULL,'2026-02-02','2026-01-21 11:59:56.825',1200000.00,534000.00),(2,7,7,'Thiếu ngủ, stress','Điều chỉnh chế độ ăn + luyện tập nhẹ',NULL,'2026-02-02','2026-01-21 11:59:56.892',280000.00,188000.00),(3,8,4,'Thiếu ngủ, stress','Điều chỉnh chế độ ăn + luyện tập nhẹ',NULL,'2026-02-17','2026-01-21 11:59:56.924',500000.00,251000.00),(4,12,5,'Viêm da cơ địa','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-02-03','2026-01-21 11:59:56.978',1260000.00,0.00),(5,1,8,'Viêm họng','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-27','2026-01-21 12:21:04.701',350000.00,350000.00),(6,1,6,'Thiếu ngủ, stress','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-10','2026-01-21 12:21:04.771',350000.00,350000.00),(7,2,2,'Rối loạn tiêu hóa','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-16','2026-01-21 12:21:04.797',600000.00,211000.00),(8,3,8,'Cảm cúm','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-27','2026-01-21 12:21:04.822',920000.00,519000.00),(9,3,3,'Viêm da cơ địa','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-25','2026-01-21 12:21:04.848',200000.00,200000.00),(10,3,3,'Rối loạn tiêu hóa','Điều chỉnh chế độ ăn + luyện tập nhẹ',NULL,'2026-01-27','2026-01-21 12:21:04.871',400000.00,319000.00),(11,4,1,'Cảm cúm','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-27','2026-01-21 12:21:04.896',450000.00,171000.00),(12,4,8,'Cảm cúm','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-19','2026-01-21 12:21:04.916',560000.00,229000.00),(13,4,4,'Viêm da cơ địa','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-27','2026-01-21 12:21:04.932',450000.00,193000.00),(14,5,8,'Thiếu ngủ, stress','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-27','2026-01-21 12:21:04.960',500000.00,140000.00),(15,5,5,'Thiếu ngủ, stress','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-27','2026-01-21 12:21:04.983',1260000.00,784000.00),(16,6,1,'Rối loạn tiêu hóa','Điều chỉnh chế độ ăn + luyện tập nhẹ',NULL,'2026-01-27','2026-01-21 12:21:05.014',1200000.00,312000.00),(17,7,5,'Cảm cúm','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-25','2026-01-21 12:21:05.035',560000.00,287000.00),(18,7,4,'Rối loạn tiêu hóa','Bôi thuốc theo chỉ định + dưỡng ẩm',NULL,'2026-01-18','2026-01-21 12:21:05.059',500000.00,355000.00),(19,7,4,'Cảm cúm','Điều chỉnh chế độ ăn + luyện tập nhẹ',NULL,'2026-01-22','2026-01-21 12:21:05.093',200000.00,0.00),(20,8,3,'Rối loạn tiêu hóa','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-27','2026-01-21 12:21:05.112',700000.00,287000.00),(21,8,3,'Rối loạn tiêu hóa','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-25','2026-01-21 12:21:05.137',250000.00,85000.00),(22,8,6,'Tăng huyết áp nhẹ','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-27','2026-01-21 12:21:05.161',700000.00,0.00),(23,9,2,'Tăng huyết áp nhẹ','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-13','2026-01-21 12:21:05.180',1050000.00,0.00),(24,9,6,'Viêm họng','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-27','2026-01-21 12:21:05.198',280000.00,0.00),(25,9,5,'Thiếu ngủ, stress','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-27','2026-01-21 12:21:05.215',560000.00,560000.00),(26,10,5,'Rối loạn tiêu hóa','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-27','2026-01-21 12:21:05.233',910000.00,254000.00),(27,11,2,'Cảm cúm','Bôi thuốc theo chỉ định + dưỡng ẩm',NULL,'2026-01-27','2026-01-21 12:21:05.255',600000.00,310000.00),(28,12,3,'Viêm da cơ địa','Bôi thuốc theo chỉ định + dưỡng ẩm',NULL,'2026-01-14','2026-01-21 12:21:05.273',900000.00,606000.00),(29,12,3,'Viêm họng','Điều chỉnh chế độ ăn + luyện tập nhẹ',NULL,'2026-01-23','2026-01-21 12:21:05.299',450000.00,252000.00),(30,12,3,'Viêm da cơ địa','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-10','2026-01-21 12:21:05.327',250000.00,60000.00),(31,13,1,'Viêm da cơ địa','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-24','2026-01-21 12:21:05.341',450000.00,260000.00),(32,13,1,'Rối loạn tiêu hóa','Bôi thuốc theo chỉ định + dưỡng ẩm',NULL,'2026-01-27','2026-01-21 12:21:05.362',1500000.00,0.00),(33,13,6,'Cảm cúm','Bôi thuốc theo chỉ định + dưỡng ẩm',NULL,'2026-01-19','2026-01-21 12:21:05.385',350000.00,56000.00),(34,14,7,'Tăng huyết áp nhẹ','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-19','2026-01-21 12:21:05.404',1050000.00,438000.00),(35,15,8,'Viêm da cơ địa','Điều chỉnh chế độ ăn + luyện tập nhẹ',NULL,'2026-01-21','2026-01-21 12:21:05.431',1290000.00,630000.00),(36,16,3,'Cảm cúm','Bôi thuốc theo chỉ định + dưỡng ẩm',NULL,'2026-01-21','2026-01-21 12:21:05.456',200000.00,34000.00),(37,16,7,'Thiếu ngủ, stress','Bôi thuốc theo chỉ định + dưỡng ẩm',NULL,'2026-01-25','2026-01-21 12:21:05.477',750000.00,637000.00),(38,17,6,'Tăng huyết áp nhẹ','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-17','2026-01-21 12:21:05.513',700000.00,458000.00),(39,18,5,'Tăng huyết áp nhẹ','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-16','2026-01-21 12:21:05.542',630000.00,427000.00),(40,18,2,'Thiếu ngủ, stress','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-27','2026-01-21 12:21:05.566',1050000.00,210000.00),(41,18,8,'Viêm da cơ địa','Theo dõi thêm 7 ngày, tái khám nếu nặng hơn',NULL,'2026-01-16','2026-01-21 12:21:05.586',150000.00,0.00),(42,19,6,'Thiếu ngủ, stress','Bôi thuốc theo chỉ định + dưỡng ẩm',NULL,'2026-01-26','2026-01-21 12:21:05.602',630000.00,0.00),(43,19,3,'Tăng huyết áp nhẹ','Điều chỉnh chế độ ăn + luyện tập nhẹ',NULL,'2026-01-26','2026-01-21 12:21:05.626',200000.00,50000.00),(44,20,2,'Viêm họng','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-19','2026-01-21 12:21:05.640',150000.00,48000.00),(45,20,8,'Cảm cúm','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-27','2026-01-21 12:21:05.655',1060000.00,538000.00),(46,20,8,'Tăng huyết áp nhẹ','Uống thuốc theo đơn + nghỉ ngơi',NULL,'2026-01-27','2026-01-21 12:21:05.687',900000.00,540000.00);
/*!40000 ALTER TABLE `medical_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SYSTEM',
  `metadata` json DEFAULT NULL,
  `read_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `notifications_user_id_read_at_created_at_idx` (`user_id`,`read_at`,`created_at`),
  CONSTRAINT `notifications_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,29,'Bạn có lịch hẹn mới','Lê Quang Huy đã tạo lịch hẹn lúc 10:00 08/05/2026.','APPOINTMENT','{\"appointmentId\": 135}',NULL,'2026-05-07 15:56:43.831'),(2,17,'Bạn có lịch hẹn mới','Lê Quang Huy đã tạo lịch hẹn lúc 23:32 07/05/2026.','APPOINTMENT','{\"appointmentId\": 139}',NULL,'2026-05-07 16:33:12.653'),(3,5,'Lịch hẹn mới','Ngô Thùy Dương đã đặt lịch khám lúc 09:00 08/06/2026.','APPOINTMENT','{\"appointmentId\": 140}','2026-06-06 15:00:13.607','2026-06-06 14:58:35.168'),(4,5,'Lịch hẹn mới','Ngô Thùy Dương đã đặt lịch khám lúc 09:00 10/06/2026.','APPOINTMENT','{\"appointmentId\": 141}',NULL,'2026-06-06 14:59:27.923'),(5,18,'Lịch hẹn đã được xác nhận','Lịch hẹn #140 vừa được cập nhật trạng thái CONFIRMED.','APPOINTMENT','{\"status\": \"CONFIRMED\", \"appointmentId\": 140}','2026-06-06 15:01:43.058','2026-06-06 15:01:24.196'),(6,18,'Lịch hẹn đã bị hủy','Lịch hẹn #140 vừa được cập nhật trạng thái CANCELLED_BY_DOCTOR.','APPOINTMENT','{\"status\": \"CANCELLED_BY_DOCTOR\", \"appointmentId\": 140}',NULL,'2026-06-06 15:06:21.025');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `patient_profiles`
--

DROP TABLE IF EXISTS `patient_profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `patient_profiles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `dob` date DEFAULT NULL,
  `gender` enum('MALE','FEMALE','OTHER') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `insurance_code` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `note` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `patient_profiles_user_id_key` (`user_id`),
  CONSTRAINT `patient_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `patient_profiles`
--

LOCK TABLES `patient_profiles` WRITE;
/*!40000 ALTER TABLE `patient_profiles` DISABLE KEYS */;
INSERT INTO `patient_profiles` VALUES (1,10,'1986-05-13','FEMALE','Hà Nội','BHYT-380418',NULL),(2,11,'1991-01-07','MALE','Hà Nội','BHYT-275988',NULL),(3,12,'2005-04-23','OTHER','Hà Nội','BHYT-534054',NULL),(4,13,'1998-10-25','FEMALE','Hà Nội','BHYT-156223',NULL),(5,14,'2003-09-02','MALE','Hà Nội','BHYT-278908',NULL),(6,15,'1997-09-18','OTHER','Hà Nội','BHYT-682043',NULL),(7,16,'2007-11-17','FEMALE','Hà Nội','BHYT-665412',NULL),(8,17,'2001-12-04','FEMALE','Hà Nội','BHYT-599737',NULL),(9,18,'1986-02-23','FEMALE','Hà Nội','BHYT-993023',NULL),(10,19,'1994-02-13','FEMALE','Hà Nội','BHYT-116025',NULL),(11,20,'1987-07-18','OTHER','Hà Nội','BHYT-890990',NULL),(12,21,'2003-06-24','OTHER','Hà Nội','BHYT-903298',NULL),(13,22,'2006-06-01','MALE','Hà Nội','BHYT-284443',NULL),(14,23,'1997-10-02','MALE','Hà Nội','BHYT-972902',NULL),(15,24,'1992-02-03','FEMALE','Hà Nội','BHYT-632600',NULL),(16,25,'2006-10-06','OTHER','Hà Nội','BHYT-590339',NULL),(17,26,'1995-05-20','MALE','Hà Nội','BHYT-371853',NULL),(18,27,'2006-08-23','OTHER','Hà Nội','BHYT-654621',NULL),(19,28,'2002-07-10','FEMALE','Hà Nội','BHYT-900721',NULL),(20,29,'2002-04-01','OTHER','Hà Nội','BHYT-210766',NULL),(21,30,NULL,'FEMALE',NULL,NULL,NULL);
/*!40000 ALTER TABLE `patient_profiles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `medical_record_id` int NOT NULL,
  `patient_profile_id` int NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `method` enum('CASH','TRANSFER','CARD','E_WALLET','OTHER') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CASH',
  `status` enum('PENDING','SUCCESS','FAILED','REFUNDED','CANCELLED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `provider_ref` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `note` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `paid_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `payments_medical_record_id_idx` (`medical_record_id`),
  KEY `payments_patient_profile_id_idx` (`patient_profile_id`),
  CONSTRAINT `payments_medical_record_id_fkey` FOREIGN KEY (`medical_record_id`) REFERENCES `medical_records` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `payments_patient_profile_id_fkey` FOREIGN KEY (`patient_profile_id`) REFERENCES `patient_profiles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=120 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES (1,2,7,95000.00,'CASH','SUCCESS','SEED-388788',NULL,'2026-01-21 11:59:56.904','2026-01-21 11:59:56.904'),(2,1,1,168000.00,'OTHER','PENDING',NULL,NULL,'2026-01-21 12:06:06.306','2026-01-21 12:06:06.306'),(3,1,1,336000.00,'CASH','PENDING','SEED-971805',NULL,'2026-01-21 12:06:06.317','2026-01-21 12:06:06.317'),(4,1,1,156000.00,'CASH','SUCCESS',NULL,NULL,'2026-01-21 12:06:06.323','2026-01-21 12:06:06.323'),(5,1,1,156000.00,'CARD','SUCCESS','SEED-419359',NULL,'2026-01-21 12:06:06.334','2026-01-21 12:06:06.334'),(6,1,1,222000.00,'OTHER','SUCCESS',NULL,NULL,'2026-01-21 12:06:06.340','2026-01-21 12:06:06.340'),(7,2,7,48000.00,'E_WALLET','SUCCESS','SEED-390098',NULL,'2026-01-21 12:06:06.346','2026-01-21 12:06:06.346'),(8,2,7,36000.00,'CASH','PENDING',NULL,NULL,'2026-01-21 12:06:06.350','2026-01-21 12:06:06.350'),(9,2,7,21000.00,'CARD','PENDING','SEED-362453',NULL,'2026-01-21 12:06:06.353','2026-01-21 12:06:06.353'),(10,2,7,28000.00,'OTHER','SUCCESS','SEED-176773',NULL,'2026-01-21 12:06:06.356','2026-01-21 12:06:06.356'),(11,2,7,28000.00,'OTHER','PENDING',NULL,NULL,'2026-01-21 12:06:06.362','2026-01-21 12:06:06.362'),(12,2,7,17000.00,'TRANSFER','SUCCESS','SEED-573458',NULL,'2026-01-21 12:06:06.366','2026-01-21 12:06:06.366'),(13,3,8,135000.00,'E_WALLET','SUCCESS',NULL,NULL,'2026-01-21 12:06:06.371','2026-01-21 12:06:06.371'),(14,3,8,54000.00,'CARD','PENDING','SEED-448485',NULL,'2026-01-21 12:06:06.375','2026-01-21 12:06:06.375'),(15,3,8,54000.00,'CASH','PENDING',NULL,NULL,'2026-01-21 12:06:06.378','2026-01-21 12:06:06.378'),(16,3,8,116000.00,'CARD','SUCCESS','SEED-286109',NULL,'2026-01-21 12:06:06.380','2026-01-21 12:06:06.380'),(17,4,12,214000.00,'TRANSFER','PENDING','SEED-360190',NULL,'2026-01-21 12:06:06.384','2026-01-21 12:06:06.384'),(18,4,12,315000.00,'CARD','PENDING','SEED-749832',NULL,'2026-01-21 12:06:06.388','2026-01-21 12:06:06.388'),(19,5,1,70000.00,'OTHER','SUCCESS','SEED-620351',NULL,'2026-01-21 12:21:04.762','2026-01-21 12:21:04.762'),(20,6,1,136000.00,'CARD','SUCCESS',NULL,NULL,'2026-01-21 12:21:04.786','2026-01-21 12:21:04.786'),(21,6,1,70000.00,'CARD','SUCCESS',NULL,NULL,'2026-01-21 12:21:04.790','2026-01-21 12:21:04.790'),(22,6,1,73000.00,'OTHER','SUCCESS',NULL,NULL,'2026-01-21 12:21:04.793','2026-01-21 12:21:04.793'),(23,7,2,138000.00,'TRANSFER','SUCCESS','SEED-522793',NULL,'2026-01-21 12:21:04.810','2026-01-21 12:21:04.810'),(24,7,2,73000.00,'TRANSFER','SUCCESS','SEED-558226',NULL,'2026-01-21 12:21:04.813','2026-01-21 12:21:04.813'),(25,7,2,194000.00,'CASH','PENDING','SEED-498526',NULL,'2026-01-21 12:21:04.817','2026-01-21 12:21:04.817'),(26,8,3,432000.00,'CARD','SUCCESS',NULL,NULL,'2026-01-21 12:21:04.839','2026-01-21 12:21:04.839'),(27,8,3,136000.00,'OTHER','PENDING','SEED-756247',NULL,'2026-01-21 12:21:04.842','2026-01-21 12:21:04.842'),(28,8,3,87000.00,'CASH','SUCCESS','SEED-242471',NULL,'2026-01-21 12:21:04.845','2026-01-21 12:21:04.845'),(29,9,3,40000.00,'E_WALLET','PENDING',NULL,NULL,'2026-01-21 12:21:04.858','2026-01-21 12:21:04.858'),(30,9,3,64000.00,'OTHER','PENDING','SEED-598850',NULL,'2026-01-21 12:21:04.860','2026-01-21 12:21:04.860'),(31,9,3,54000.00,'CASH','SUCCESS','SEED-794465',NULL,'2026-01-21 12:21:04.863','2026-01-21 12:21:04.863'),(32,9,3,36000.00,'CASH','SUCCESS','SEED-614521',NULL,'2026-01-21 12:21:04.866','2026-01-21 12:21:04.866'),(33,10,3,96000.00,'CASH','SUCCESS','SEED-618689',NULL,'2026-01-21 12:21:04.882','2026-01-21 12:21:04.882'),(34,10,3,182000.00,'CARD','SUCCESS','SEED-681989',NULL,'2026-01-21 12:21:04.887','2026-01-21 12:21:04.887'),(35,10,3,41000.00,'CARD','SUCCESS','SEED-131659',NULL,'2026-01-21 12:21:04.891','2026-01-21 12:21:04.891'),(36,11,4,144000.00,'OTHER','PENDING',NULL,NULL,'2026-01-21 12:21:04.910','2026-01-21 12:21:04.910'),(37,11,4,171000.00,'OTHER','SUCCESS','SEED-647591',NULL,'2026-01-21 12:21:04.912','2026-01-21 12:21:04.912'),(38,12,4,229000.00,'OTHER','SUCCESS',NULL,NULL,'2026-01-21 12:21:04.926','2026-01-21 12:21:04.926'),(39,13,4,153000.00,'E_WALLET','PENDING',NULL,NULL,'2026-01-21 12:21:04.946','2026-01-21 12:21:04.946'),(40,13,4,247000.00,'OTHER','PENDING',NULL,NULL,'2026-01-21 12:21:04.948','2026-01-21 12:21:04.948'),(41,13,4,126000.00,'CASH','PENDING',NULL,NULL,'2026-01-21 12:21:04.951','2026-01-21 12:21:04.951'),(42,13,4,193000.00,'TRANSFER','SUCCESS','SEED-186135',NULL,'2026-01-21 12:21:04.953','2026-01-21 12:21:04.953'),(43,14,5,140000.00,'CASH','SUCCESS','SEED-710662',NULL,'2026-01-21 12:21:04.977','2026-01-21 12:21:04.977'),(44,15,5,541000.00,'CASH','PENDING','SEED-759989',NULL,'2026-01-21 12:21:04.998','2026-01-21 12:21:04.998'),(45,15,5,277000.00,'E_WALLET','PENDING','SEED-187968',NULL,'2026-01-21 12:21:05.001','2026-01-21 12:21:05.001'),(46,15,5,327000.00,'E_WALLET','SUCCESS','SEED-333617',NULL,'2026-01-21 12:21:05.003','2026-01-21 12:21:05.003'),(47,15,5,457000.00,'CASH','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.007','2026-01-21 12:21:05.007'),(48,16,6,312000.00,'TRANSFER','SUCCESS','SEED-218070',NULL,'2026-01-21 12:21:05.029','2026-01-21 12:21:05.029'),(49,17,7,224000.00,'E_WALLET','SUCCESS','SEED-309846',NULL,'2026-01-21 12:21:05.048','2026-01-21 12:21:05.048'),(50,17,7,80000.00,'CARD','PENDING',NULL,NULL,'2026-01-21 12:21:05.053','2026-01-21 12:21:05.053'),(51,17,7,63000.00,'E_WALLET','SUCCESS','SEED-533863',NULL,'2026-01-21 12:21:05.055','2026-01-21 12:21:05.055'),(52,18,7,175000.00,'CASH','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.076','2026-01-21 12:21:05.076'),(53,18,7,48000.00,'CARD','SUCCESS','SEED-496364',NULL,'2026-01-21 12:21:05.080','2026-01-21 12:21:05.080'),(54,18,7,132000.00,'CASH','SUCCESS','SEED-320157',NULL,'2026-01-21 12:21:05.085','2026-01-21 12:21:05.085'),(55,19,7,90000.00,'CARD','PENDING','SEED-816733',NULL,'2026-01-21 12:21:05.109','2026-01-21 12:21:05.109'),(56,20,8,287000.00,'E_WALLET','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.130','2026-01-21 12:21:05.130'),(57,21,8,132000.00,'OTHER','PENDING',NULL,NULL,'2026-01-21 12:21:05.153','2026-01-21 12:21:05.153'),(58,21,8,85000.00,'OTHER','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.156','2026-01-21 12:21:05.156'),(59,22,8,266000.00,'TRANSFER','PENDING',NULL,NULL,'2026-01-21 12:21:05.178','2026-01-21 12:21:05.178'),(60,23,9,430000.00,'OTHER','PENDING','SEED-531363',NULL,'2026-01-21 12:21:05.194','2026-01-21 12:21:05.194'),(61,24,9,47000.00,'CARD','PENDING','SEED-226783',NULL,'2026-01-21 12:21:05.210','2026-01-21 12:21:05.210'),(62,24,9,165000.00,'OTHER','PENDING',NULL,NULL,'2026-01-21 12:21:05.213','2026-01-21 12:21:05.213'),(63,25,9,308000.00,'CARD','PENDING','SEED-991337',NULL,'2026-01-21 12:21:05.227','2026-01-21 12:21:05.227'),(64,26,10,172000.00,'OTHER','PENDING',NULL,NULL,'2026-01-21 12:21:05.246','2026-01-21 12:21:05.246'),(65,26,10,254000.00,'CASH','SUCCESS','SEED-667172',NULL,'2026-01-21 12:21:05.248','2026-01-21 12:21:05.248'),(66,26,10,354000.00,'OTHER','PENDING','SEED-968891',NULL,'2026-01-21 12:21:05.251','2026-01-21 12:21:05.251'),(67,27,11,186000.00,'OTHER','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.267','2026-01-21 12:21:05.267'),(68,27,11,124000.00,'E_WALLET','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.270','2026-01-21 12:21:05.270'),(69,28,12,234000.00,'CARD','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.289','2026-01-21 12:21:05.289'),(70,28,12,219000.00,'OTHER','PENDING','SEED-710801',NULL,'2026-01-21 12:21:05.292','2026-01-21 12:21:05.292'),(71,28,12,372000.00,'OTHER','SUCCESS','SEED-944745',NULL,'2026-01-21 12:21:05.294','2026-01-21 12:21:05.294'),(72,29,12,121000.00,'OTHER','SUCCESS','SEED-526810',NULL,'2026-01-21 12:21:05.313','2026-01-21 12:21:05.313'),(73,29,12,78000.00,'OTHER','PENDING','SEED-756573',NULL,'2026-01-21 12:21:05.317','2026-01-21 12:21:05.317'),(74,29,12,161000.00,'TRANSFER','PENDING',NULL,NULL,'2026-01-21 12:21:05.319','2026-01-21 12:21:05.319'),(75,29,12,131000.00,'CASH','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.321','2026-01-21 12:21:05.321'),(76,30,12,60000.00,'OTHER','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.337','2026-01-21 12:21:05.337'),(77,31,13,99000.00,'E_WALLET','PENDING','SEED-963437',NULL,'2026-01-21 12:21:05.354','2026-01-21 12:21:05.354'),(78,31,13,260000.00,'E_WALLET','SUCCESS','SEED-713980',NULL,'2026-01-21 12:21:05.356','2026-01-21 12:21:05.356'),(79,32,13,216000.00,'OTHER','PENDING','SEED-963854',NULL,'2026-01-21 12:21:05.379','2026-01-21 12:21:05.379'),(80,32,13,729000.00,'CASH','PENDING',NULL,NULL,'2026-01-21 12:21:05.381','2026-01-21 12:21:05.381'),(81,33,13,56000.00,'TRANSFER','SUCCESS','SEED-125287',NULL,'2026-01-21 12:21:05.396','2026-01-21 12:21:05.396'),(82,33,13,170000.00,'OTHER','PENDING',NULL,NULL,'2026-01-21 12:21:05.399','2026-01-21 12:21:05.399'),(83,33,13,85000.00,'TRANSFER','PENDING','SEED-441630',NULL,'2026-01-21 12:21:05.401','2026-01-21 12:21:05.401'),(84,34,14,189000.00,'E_WALLET','SUCCESS','SEED-848575',NULL,'2026-01-21 12:21:05.421','2026-01-21 12:21:05.421'),(85,34,14,249000.00,'OTHER','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.424','2026-01-21 12:21:05.424'),(86,34,14,110000.00,'E_WALLET','PENDING','SEED-576396',NULL,'2026-01-21 12:21:05.427','2026-01-21 12:21:05.427'),(87,35,15,748000.00,'E_WALLET','PENDING',NULL,NULL,'2026-01-21 12:21:05.446','2026-01-21 12:21:05.446'),(88,35,15,387000.00,'OTHER','SUCCESS','SEED-318168',NULL,'2026-01-21 12:21:05.449','2026-01-21 12:21:05.449'),(89,35,15,243000.00,'CASH','SUCCESS','SEED-977912',NULL,'2026-01-21 12:21:05.453','2026-01-21 12:21:05.453'),(90,36,16,78000.00,'CARD','PENDING',NULL,NULL,'2026-01-21 12:21:05.467','2026-01-21 12:21:05.467'),(91,36,16,34000.00,'OTHER','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.470','2026-01-21 12:21:05.470'),(92,36,16,71000.00,'TRANSFER','PENDING','SEED-493530',NULL,'2026-01-21 12:21:05.473','2026-01-21 12:21:05.473'),(93,37,16,300000.00,'OTHER','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.492','2026-01-21 12:21:05.492'),(94,37,16,252000.00,'E_WALLET','SUCCESS','SEED-714157',NULL,'2026-01-21 12:21:05.496','2026-01-21 12:21:05.496'),(95,37,16,85000.00,'OTHER','SUCCESS','SEED-678803',NULL,'2026-01-21 12:21:05.501','2026-01-21 12:21:05.501'),(96,37,16,67000.00,'E_WALLET','PENDING','SEED-575029',NULL,'2026-01-21 12:21:05.506','2026-01-21 12:21:05.506'),(97,38,17,378000.00,'CARD','SUCCESS','SEED-577005',NULL,'2026-01-21 12:21:05.528','2026-01-21 12:21:05.528'),(98,38,17,80000.00,'CASH','SUCCESS','SEED-783661',NULL,'2026-01-21 12:21:05.533','2026-01-21 12:21:05.533'),(99,38,17,60000.00,'OTHER','PENDING','SEED-849102',NULL,'2026-01-21 12:21:05.537','2026-01-21 12:21:05.537'),(100,39,18,340000.00,'CASH','PENDING','SEED-181269',NULL,'2026-01-21 12:21:05.555','2026-01-21 12:21:05.555'),(101,39,18,170000.00,'CARD','SUCCESS','SEED-861933',NULL,'2026-01-21 12:21:05.558','2026-01-21 12:21:05.558'),(102,39,18,257000.00,'TRANSFER','SUCCESS','SEED-323991',NULL,'2026-01-21 12:21:05.563','2026-01-21 12:21:05.563'),(103,40,18,210000.00,'CASH','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.583','2026-01-21 12:21:05.583'),(104,41,18,24000.00,'OTHER','PENDING',NULL,NULL,'2026-01-21 12:21:05.598','2026-01-21 12:21:05.598'),(105,42,19,182000.00,'E_WALLET','PENDING','SEED-855887',NULL,'2026-01-21 12:21:05.615','2026-01-21 12:21:05.615'),(106,42,19,352000.00,'TRANSFER','PENDING','SEED-750149',NULL,'2026-01-21 12:21:05.618','2026-01-21 12:21:05.618'),(107,42,19,214000.00,'CARD','PENDING',NULL,NULL,'2026-01-21 12:21:05.620','2026-01-21 12:21:05.620'),(108,43,19,50000.00,'OTHER','SUCCESS','SEED-508027',NULL,'2026-01-21 12:21:05.637','2026-01-21 12:21:05.637'),(109,44,20,48000.00,'CARD','SUCCESS','SEED-446149',NULL,'2026-01-21 12:21:05.651','2026-01-21 12:21:05.651'),(110,45,20,392000.00,'TRANSFER','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.673','2026-01-21 12:21:05.673'),(111,45,20,400000.00,'CARD','PENDING','SEED-370097',NULL,'2026-01-21 12:21:05.676','2026-01-21 12:21:05.676'),(112,45,20,160000.00,'E_WALLET','PENDING','SEED-679339',NULL,'2026-01-21 12:21:05.678','2026-01-21 12:21:05.678'),(113,45,20,146000.00,'CASH','SUCCESS','SEED-182991',NULL,'2026-01-21 12:21:05.680','2026-01-21 12:21:05.680'),(114,46,20,450000.00,'OTHER','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.699','2026-01-21 12:21:05.699'),(115,46,20,90000.00,'CASH','SUCCESS',NULL,NULL,'2026-01-21 12:21:05.702','2026-01-21 12:21:05.702'),(116,5,1,280000.00,'TRANSFER','SUCCESS','https://res.cloudinary.com/ddmpj6u9f/image/upload/v1769072647/fee_evidence/s4nhsnf6khhknvh4vhz0.jpg',NULL,'2026-01-22 09:05:03.684','2026-01-22 09:03:59.103'),(117,9,3,110000.00,'TRANSFER','SUCCESS','https://res.cloudinary.com/ddmpj6u9f/image/upload/v1769073046/fee_evidence/cbgc2sfxal3wcxpikzpx.jpg',NULL,'2026-01-22 09:10:53.144','2026-01-22 09:10:37.373'),(118,6,1,71000.00,'TRANSFER','SUCCESS','https://res.cloudinary.com/ddmpj6u9f/image/upload/v1769834832/fee_evidence/mlnwm3bg9sjou9fhvwhd.jpg',NULL,'2026-01-31 06:50:13.069','2026-01-31 04:47:10.401'),(119,25,9,560000.00,'TRANSFER','SUCCESS','https://res.cloudinary.com/ddmpj6u9f/image/upload/v1780754953/fee_evidence/fubvghz221ikm233fkvp.jpg',NULL,'2026-06-06 14:10:00.175','2026-06-06 14:09:12.500');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rooms`
--

DROP TABLE IF EXISTS `rooms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rooms` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ward_id` int NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `room_type` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `rooms_ward_id_idx` (`ward_id`),
  CONSTRAINT `rooms_ward_id_fkey` FOREIGN KEY (`ward_id`) REFERENCES `wards` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rooms`
--

LOCK TABLES `rooms` WRITE;
/*!40000 ALTER TABLE `rooms` DISABLE KEYS */;
/*!40000 ALTER TABLE `rooms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_insurance_coverage`
--

DROP TABLE IF EXISTS `service_insurance_coverage`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_insurance_coverage` (
  `service_id` int NOT NULL,
  `insurance_id` int NOT NULL,
  `coverage_rate` decimal(5,2) DEFAULT NULL,
  PRIMARY KEY (`service_id`,`insurance_id`),
  KEY `service_insurance_coverage_insurance_id_fkey` (`insurance_id`),
  CONSTRAINT `service_insurance_coverage_insurance_id_fkey` FOREIGN KEY (`insurance_id`) REFERENCES `insurance_plans` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `service_insurance_coverage_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_insurance_coverage`
--

LOCK TABLES `service_insurance_coverage` WRITE;
/*!40000 ALTER TABLE `service_insurance_coverage` DISABLE KEYS */;
/*!40000 ALTER TABLE `service_insurance_coverage` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `services`
--

DROP TABLE IF EXISTS `services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `services` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `specialty_id` int DEFAULT NULL,
  `price` decimal(12,2) NOT NULL,
  `description` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `department_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `services_specialty_id_fkey` (`specialty_id`),
  KEY `services_department_id_fkey` (`department_id`),
  CONSTRAINT `services_department_id_fkey` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `services_specialty_id_fkey` FOREIGN KEY (`specialty_id`) REFERENCES `specialties` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `services`
--

LOCK TABLES `services` WRITE;
/*!40000 ALTER TABLE `services` DISABLE KEYS */;
INSERT INTO `services` VALUES (1,'Khám tim mạch tổng quát',1,300000.00,'Đánh giá tổng quát tim mạch.',1,NULL),(2,'Siêu âm tim',1,450000.00,'Siêu âm Doppler tim.',1,NULL),(3,'Điện tim (ECG)',1,150000.00,'Ghi điện tim cơ bản.',1,NULL),(4,'Khám nội tổng hợp',5,250000.00,'Khám nội khoa tổng quát.',1,NULL),(5,'Tư vấn dinh dưỡng',5,200000.00,'Tư vấn chế độ ăn và lối sống.',1,NULL),(6,'Khám da liễu',3,280000.00,'Khám và tư vấn điều trị da liễu.',1,NULL),(7,'Điều trị mụn cơ bản',3,350000.00,'Liệu trình chăm sóc và điều trị mụn.',1,NULL),(8,'Khám nhi tổng quát',2,220000.00,'Khám sức khỏe tổng quát cho trẻ.',1,NULL),(9,'Khám Tai Mũi Họng',4,240000.00,'Khám viêm họng, viêm xoang, tai.',1,NULL),(10,'Thuốc tiêu hóa',NULL,100000.00,NULL,1,NULL);
/*!40000 ALTER TABLE `services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `specialties`
--

DROP TABLE IF EXISTS `specialties`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `specialties` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `specialties`
--

LOCK TABLES `specialties` WRITE;
/*!40000 ALTER TABLE `specialties` DISABLE KEYS */;
INSERT INTO `specialties` VALUES (1,'Tim mạch','Khám và điều trị các bệnh lý tim mạch.'),(2,'Nhi khoa','Khám và điều trị bệnh cho trẻ em.'),(3,'Da liễu','Điều trị các vấn đề về da, mụn, nám, sẹo.'),(4,'Tai Mũi Họng','Khám và điều trị các bệnh về tai, mũi, họng.'),(5,'Nội tổng hợp','Khám và điều trị các bệnh nội khoa thường gặp.');
/*!40000 ALTER TABLE `specialties` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` enum('PATIENT','DOCTOR','STAFF','ACCOUNTANT','ADMIN') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  `avatar` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `google_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_key` (`email`),
  UNIQUE KEY `users_google_id_key` (`google_id`)
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'kiriaanh@gmail.com','$2b$10$vWOXPaPSUZ9Va7rH870vu.MDjAQe9QnPSrQRsMPylJJE2HxQcV5im','Nguyễn Ngọc Ánh','0900000000','ADMIN','ACTIVE','2026-01-21 11:59:55.750','2026-01-21 11:59:55.750',NULL,NULL),(2,'khoa.nguyen@annaclinic.com','$2b$10$bsVQmqOkhdxBAqxE9t7ureov7o82fLUl5NGTqIaqnFCelknWFc5T.','Nguyễn Văn Khoa','0911223344','DOCTOR','ACTIVE','2026-01-21 11:59:55.867','2026-06-03 14:49:13.458','https://res.cloudinary.com/ddmpj6u9f/image/upload/v1780498152/clinic/avatars/user_2.png',NULL),(3,'long.pham@annaclinic.com','$2b$10$8SOJmwyD2pz0PYIeeBYI1.O6K/3UiXizWFcXYnPozkJEnYVzZppSS','Phạm Đức Long','0911002200','DOCTOR','ACTIVE','2026-01-21 11:59:55.971','2026-01-21 11:59:55.971',NULL,NULL),(4,'mai.tran@annaclinic.com','$2b$10$AAhFGMv5tsIf.6X/AC6n5.KbXYpxsH.sfvNO.9zWbt.5SlHSgR4.i','Trần Thị Mai','0933445566','DOCTOR','ACTIVE','2026-01-21 11:59:56.067','2026-01-21 11:59:56.067',NULL,NULL),(5,'huy.le@annaclinic.com','$2b$10$vP3TIRa67XOi7eht/oEcw.Fxe28TgvRwXrvwGy.YIbZdDuqthEtVy','Lê Quang Huy','0909111222','DOCTOR','ACTIVE','2026-01-21 11:59:56.170','2026-01-21 11:59:56.170',NULL,NULL),(6,'chi.hoang@annaclinic.com','$2b$10$IQz/N4cF/Dp4IDXD6XIGGOdlnJ4zCuOZFcCxgqa6K2dhXavQj56eu','Hoàng Lan Chi','0944552211','DOCTOR','ACTIVE','2026-01-21 11:59:56.276','2026-01-21 11:59:56.276',NULL,NULL),(7,'trang.vu@annaclinic.com','$2b$10$a2Im56pV6NxC/M0DoPSxpu/..W/YpsDcdiumBG/qO3AP.tw.wKv.6','Vũ Thu Trang','0977889900','DOCTOR','ACTIVE','2026-01-21 11:59:56.390','2026-01-21 11:59:56.390',NULL,NULL),(8,'hanh.dang@annaclinic.com','$2b$10$FKI7Ekt6lUweLBkiuR1lnec9m79IqnAkFhgo7Wp.0ln2UeGKe7cyi','Đặng Thị Hạnh','0966221100','DOCTOR','ACTIVE','2026-01-21 11:59:56.491','2026-01-21 11:59:56.491',NULL,NULL),(9,'tuan.ngo@annaclinic.com','$2b$10$8.nL9qnda1cusFG64lOsG.8MMrWzHlPHj3L.bTcVYRK4pencsLAY6','Ngô Minh Tuấn','0988332211','DOCTOR','ACTIVE','2026-01-21 11:59:56.569','2026-01-21 11:59:56.569',NULL,NULL),(10,'patient01@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Nguyễn Minh Anh','0971381813','PATIENT','ACTIVE','2026-01-21 11:59:56.666','2026-06-03 15:18:24.380','https://res.cloudinary.com/ddmpj6u9f/image/upload/v1780499903/clinic/avatars/user_10.jpg',NULL),(11,'patient02@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Trần Đức Minh','0926429010','PATIENT','ACTIVE','2026-01-21 11:59:56.679','2026-01-21 11:59:56.679',NULL,NULL),(12,'patient03@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Phạm Thu Hà','0977461861','PATIENT','ACTIVE','2026-01-21 11:59:56.687','2026-01-21 11:59:56.687',NULL,NULL),(13,'patient04@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Lê Hoàng Nam','0967672932','PATIENT','ACTIVE','2026-01-21 11:59:56.696','2026-01-21 11:59:56.696',NULL,NULL),(14,'patient05@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Vũ Quỳnh Mai','0938276351','PATIENT','ACTIVE','2026-01-21 11:59:56.705','2026-01-21 11:59:56.705',NULL,NULL),(15,'patient06@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Đặng Gia Bảo','0976989520','PATIENT','ACTIVE','2026-01-21 11:59:56.709','2026-01-21 11:59:56.709',NULL,NULL),(16,'patient07@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Hoàng Ngọc Linh','0959241336','PATIENT','ACTIVE','2026-01-21 11:59:56.717','2026-01-21 11:59:56.717',NULL,NULL),(17,'patient08@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Trương Minh Trang','0927609299','PATIENT','ACTIVE','2026-01-21 11:59:56.722','2026-01-21 14:20:36.133',NULL,NULL),(18,'patient09@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Ngô Thùy Dương','0920971173','PATIENT','ACTIVE','2026-01-21 11:59:56.727','2026-01-21 11:59:56.727',NULL,NULL),(19,'patient10@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Đỗ Khánh An','0983566458','PATIENT','ACTIVE','2026-01-21 11:59:56.734','2026-01-21 11:59:56.734',NULL,NULL),(20,'patient11@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Nguyễn Tuệ Nhi','0941888154','PATIENT','ACTIVE','2026-01-21 11:59:56.741','2026-01-21 11:59:56.741',NULL,NULL),(21,'patient12@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Trần Quốc Bảo','0973976515','PATIENT','ACTIVE','2026-01-21 11:59:56.745','2026-01-21 11:59:56.745',NULL,NULL),(22,'patient13@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Phạm Hải Yến','0981201030','PATIENT','ACTIVE','2026-01-21 11:59:56.750','2026-01-21 11:59:56.750',NULL,NULL),(23,'patient14@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Lê Thanh Tùng','0939054992','PATIENT','ACTIVE','2026-01-21 11:59:56.759','2026-01-21 11:59:56.759',NULL,NULL),(24,'patient15@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Vũ Minh Châu','0954044633','PATIENT','ACTIVE','2026-01-21 11:59:56.766','2026-01-21 11:59:56.766',NULL,NULL),(25,'patient16@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Đặng Đức Anh','0964385554','PATIENT','ACTIVE','2026-01-21 11:59:56.771','2026-01-21 11:59:56.771',NULL,NULL),(26,'patient17@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Hoàng Gia Hân','0928806795','PATIENT','ACTIVE','2026-01-21 11:59:56.778','2026-01-21 11:59:56.778',NULL,NULL),(27,'patient18@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Bùi Thu Trang','0984477452','PATIENT','ACTIVE','2026-01-21 11:59:56.783','2026-01-21 11:59:56.783',NULL,NULL),(28,'patient19@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Ngô Minh Khôi','0965120504','PATIENT','ACTIVE','2026-01-21 11:59:56.792','2026-01-21 11:59:56.792',NULL,NULL),(29,'patient20@annaclinic.com','$2b$10$SWHetSzUOmqYDi8j/wWGEOcUsW6ai7VomB9kyyAXJwiVHuFYQzas2','Đỗ Ngọc Bích','0945467712','PATIENT','ACTIVE','2026-01-21 11:59:56.802','2026-01-21 11:59:56.802',NULL,NULL),(30,'manhtran131@gmail.com','$2b$10$RzLZ5XmXPn/b2XGQrydCduZMCJnO48WMZK2gm7p.OyiDwjsVekSna','Trần Mạnh',NULL,'PATIENT','ACTIVE','2026-01-26 14:37:40.299','2026-01-26 14:37:40.299',NULL,NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `wards`
--

DROP TABLE IF EXISTS `wards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `department_id` int NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `floor` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `wards_department_id_idx` (`department_id`),
  CONSTRAINT `wards_department_id_fkey` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `wards`
--

LOCK TABLES `wards` WRITE;
/*!40000 ALTER TABLE `wards` DISABLE KEYS */;
/*!40000 ALTER TABLE `wards` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-06-06 23:09:26
