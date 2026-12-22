import "dotenv/config";
import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import { createClient } from "@supabase/supabase-js";

const app = express();
const PORT = Number(process.env.PORT || 5000);
app.use(cors({ origin: true }));
app.use(express.json({ limit: "100kb" }));

const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "ADMIN_EMAIL", "ADMIN_PASSWORD", "JWT_SECRET"];
const missing = required.filter((key) => !process.env[key]);
const supabase = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  : null;
const statuses = ["Order request sent", "Order confirmed", "Being prepared", "Out for delivery", "Delivered", "Cancelled"];
const safeMessage = (error) => error?.message || "Unexpected server error";

app.get("/api/health", (_req, res) => res.json({ message: "NSK Energy Bites API is running", databaseConfigured: Boolean(supabase), missingEnvironment: missing }));

app.post("/api/orders", async (req, res) => {
  try {
    if (!supabase) return res.status(503).json({ message: "Database is not configured. Add Supabase settings to server/.env." });
    const { id, qty, customer } = req.body || {};
    const quantity = Number(qty);
    if (typeof id !== "string" || !/^NSK-[A-Z0-9-]{8,32}$/.test(id)) return res.status(400).json({ message: "Invalid order ID." });
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) return res.status(400).json({ message: "Quantity must be between 1 and 100." });
    if (!customer || typeof customer !== "object") return res.status(400).json({ message: "Customer details are required." });
    const requiredFields = ["name", "phone", "email", "street", "area", "city", "state", "pin"];
    for (const field of requiredFields) if (typeof customer[field] !== "string" || !customer[field].trim()) return res.status(400).json({ message: `Missing customer field: ${field}` });
    if (!/^[6-9]\d{9}$/.test(customer.phone.trim())) return res.status(400).json({ message: "Invalid mobile number." });
    if (!/^[1-9]\d{5}$/.test(customer.pin.trim())) return res.status(400).json({ message: "Invalid PIN code." });
    const row = { id, quantity, total: quantity * 20, customer, status: "Order request sent" };
    const { data, error } = await supabase.from("orders").insert(row).select("id,quantity,total,customer,status,created_at").single();
    if (error) throw error;
    return res.status(201).json({ message: "Order saved", order: data });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "This order ID already exists." });
    console.error("Create order failed:", safeMessage(error));
    return res.status(500).json({ message: "Could not save the order. Please contact the business on WhatsApp." });
  }
});

app.post("/api/admin/login", (req, res) => {
  const { email, password } = req.body || {};
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.JWT_SECRET) return res.status(503).json({ message: "Admin credentials are not configured in server/.env." });
  if (email !== process.env.ADMIN_EMAIL || password !== process.env.ADMIN_PASSWORD) return res.status(401).json({ message: "Incorrect email or password." });
  const token = jwt.sign({ sub: process.env.ADMIN_EMAIL, role: "admin" }, process.env.JWT_SECRET, { expiresIn: "8h" });
  return res.json({ token, expiresIn: "8h" });
});

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== "admin" || payload.sub !== process.env.ADMIN_EMAIL) throw new Error("Invalid role");
    req.admin = payload;
    return next();
  } catch { return res.status(401).json({ message: "Admin session expired. Please sign in again." }); }
}

app.get("/api/admin/orders", requireAdmin, async (_req, res) => {
  try {
    if (!supabase) return res.status(503).json({ message: "Supabase is not configured." });
    const { data, error } = await supabase.from("orders").select("id,quantity,total,customer,status,created_at").order("created_at", { ascending: false }).limit(500);
    if (error) throw error;
    return res.json({ orders: data || [] });
  } catch (error) { console.error("List orders failed:", safeMessage(error)); return res.status(500).json({ message: "Could not load orders." }); }
});

app.patch("/api/admin/orders/:id", requireAdmin, async (req, res) => {
  try {
    if (!supabase) return res.status(503).json({ message: "Supabase is not configured." });
    const { status } = req.body || {};
    if (!statuses.includes(status)) return res.status(400).json({ message: "Unsupported order status." });
    const { data, error } = await supabase.from("orders").update({ status }).eq("id", req.params.id).select("id,status").single();
    if (error) throw error;
    return res.json({ order: data });
  } catch (error) { console.error("Update order failed:", safeMessage(error)); return res.status(500).json({ message: "Could not update order status." }); }
});

app.listen(PORT, () => console.log(`NSK Energy Bites API running at http://localhost:${PORT}`));
