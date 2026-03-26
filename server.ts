import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import crypto from "crypto";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Exemplo de como resolver o erro do Facebook que você mencionou:
  // Esta função gera o appsecret_proof necessário para chamadas seguras
  app.get("/api/facebook-proxy/auth-url", (req, res) => {
    const accessToken = "USER_ACCESS_TOKEN"; // Exemplo
    const appSecret = process.env.FACEBOOK_APP_SECRET || "";
    
    if (appSecret) {
      const appsecretProof = crypto
        .createHmac("sha256", appSecret)
        .update(accessToken)
        .digest("hex");
      
      // Agora você enviaria isso na chamada da API do Facebook
      // res.json({ appsecretProof });
    }
    res.json({ message: "Configuração de exemplo para appsecret_proof" });
  });

  // API de Gastos (Mock/Exemplo)
  app.get("/api/summary", (req, res) => {
    res.json({
      balance: 2500.50,
      income: 5000.00,
      expenses: 2499.50
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
  });
}

startServer();
