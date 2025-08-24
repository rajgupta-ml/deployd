import express from "express";
import type { Request, Response } from "express";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config({debug: true});

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req : Request, res : Response) => {
  res.send("Hello World");
});

app.get("/health", (req : Request, res : Response) => {
    res.status(200).send("OK");
})

app.listen(8080, () => {
  console.log("Server is running on port 8080");
});

