import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import YAML from "yamljs";
import swaggerUi from "swagger-ui-express";
import authRoutes from "./routes/auth.routes.js";
import router from './routes/index.js';
import doctorRoutes from "./routes/doctor.routes.js";
import patientRoutes from "./routes/patient.routes.js";
import specialtyRoutes from "./routes/specialty.routes.js";
import doctorWorkingSlotsRoutes from "./routes/doctorWorkingSlots.routes.js";
import appointmentRoutes from "./routes/appointments.routes.js";
import feedbackRoutes from "./routes/feedback.routes.js";
import medicalRecordsRoutes from "./routes/medicalRecords.routes.js";
import myPatientRoutes from "./routes/myPatient.routes.js"; 
import patientChatRoutes from "./routes/patientChat.routes.js"; 
import paymentsRoutes from "./routes/payments.routes.js";
import billingRoutes from "./routes/billing.routes.js";
import serviceRoutes from "./routes/services.routes.js";
import hospitalRoutes from "./routes/hospital.routes.js";
import staffRoutes from "./routes/staff.routes.js";
import notificationRoutes from "./routes/notifications.routes.js";
import meRoutes from "./routes/me.routes.js";
import reportsRoutes from "./routes/reports.routes.js";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(morgan('dev'));

app.use("/api", authRoutes);
app.use("/api", meRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/specialties", specialtyRoutes);
app.use("/api", doctorWorkingSlotsRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/medical-records", medicalRecordsRoutes);
app.use("/api", feedbackRoutes);
app.use("/api/patient", myPatientRoutes);
app.use("/api/patient-chat", patientChatRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/hospital", hospitalRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportsRoutes);
app.get('/', (req, res) => {
  res.send('Backend server is running! Try /api/health for details.');
});
const swaggerDocument = YAML.load('./src/docs/openapi.yaml');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/api', router);

app.use((req, res) => res.status(404).json({ error: 'Not Found' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
  console.log(`Swagger UI available at http://localhost:${PORT}/api-docs`);
});
