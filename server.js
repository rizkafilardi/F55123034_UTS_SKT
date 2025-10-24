// Rizka Filardi Toliz_F55123034
import express from "express";
import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import fs from "fs";
import cluster from "cluster";

const PROTO_PATH = "./calculator.proto";
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
	keepCase: true,
	longs: String,
	enums: String,
	defaults: true,
	oneofs: true,
});
const geometryProto = grpc.loadPackageDefinition(packageDefinition).geometry;

function HitungPersegi(call, callback) {
	const sisi = Number(call.request.sisi) || 0;
	const hasil = sisi * sisi;
	callback(null, { hasil });
}

function HitungPersegiPanjang(call, callback) {
	const panjang = Number(call.request.panjang) || 0;
	const lebar = Number(call.request.lebar) || 0;
	const hasil = panjang * lebar;
	callback(null, { hasil });
}

function HitungSegitiga(call, callback) {
	const alas = Number(call.request.alas) || 0;
	const tinggi = Number(call.request.tinggi) || 0;
	const hasil = 0.5 * alas * tinggi;
	callback(null, { hasil });
}

function HitungLingkaran(call, callback) {
	const r = Number(call.request.jari_jari) || 0;
	const hasil = Math.PI * r * r;
	callback(null, { hasil });
}

function startGrpcServer() {
	const server = new grpc.Server();
	server.addService(geometryProto.GeometryService.service, {
		HitungPersegi,
		HitungPersegiPanjang,
		HitungSegitiga,
		HitungLingkaran,
	});
	server.bindAsync(
		"0.0.0.0:50051",
		grpc.ServerCredentials.createInsecure(),
		(err, port) => {
			if (err) {
				console.error("Gagal bind gRPC server:", err);
				return;
			}
			server.start();
			console.log(`gRPC server berjalan di port ${port}`);
		}
	);
}

// Buat client gRPC untuk koneksi ke server geometry (digunakan oleh worker/Express)
const client = new geometryProto.GeometryService(
	"localhost:50051",
	grpc.credentials.createInsecure()
);

const app = express();
app.use(express.json());

function simpanLog(requestBody) {
	const timestamp = new Date().toISOString();
	const logEntry = { waktu: timestamp, request: requestBody };
	fs.appendFileSync("request_log.json", JSON.stringify(logEntry) + "\n");
}

app.post("/geometry", (req, res) => {
	const { bentuk, parameter } = req.body;

	simpanLog(req.body);

	switch (bentuk) {
		case "persegi":
			client.HitungPersegi({ sisi: parameter.sisi }, (err, response) => {
				if (err) return res.status(500).send(err);
				res.send({ hasil: response.hasil });
			});
			break;

		case "persegi_panjang":
			client.HitungPersegiPanjang(
				{ panjang: parameter.panjang, lebar: parameter.lebar },
				(err, response) => {
					if (err) return res.status(500).send(err);
					res.send({ hasil: response.hasil });
				}
			);
			break;

		case "segitiga":
			client.HitungSegitiga(
				{ alas: parameter.alas, tinggi: parameter.tinggi },
				(err, response) => {
					if (err) return res.status(500).send(err);
					res.send({ hasil: response.hasil });
				}
			);
			break;

		case "lingkaran":
			client.HitungLingkaran(
				{ jari_jari: parameter.jari_jari },
				(err, response) => {
					if (err) return res.status(500).send(err);
					res.send({ hasil: response.hasil });
				}
			);
			break;

		default:
			res.status(400).send({ error: "Bentuk tidak dikenali" });
	}
});

app.post("/geometri", async (req, res) => {
	const payload = Array.isArray(req.body) ? req.body : [req.body];

	simpanLog(payload);

	if (!Array.isArray(payload) || payload.length === 0) {
		return res.status(400).json({ error: "Body harus array berisi objek {bentuk, parameter}" });
	}

	function callGrpc(bentuk, parameter) {
		return new Promise((resolve) => {
			const onErr = (err) => resolve({ error: err.message || String(err) });

			switch (bentuk) {
				case "persegi":
					client.HitungPersegi({ sisi: parameter.sisi }, (err, response) => {
						if (err) return onErr(err);
						resolve({ hasil: response.hasil });
					});
					break;
				case "persegi_panjang":
					client.HitungPersegiPanjang(
						{ panjang: parameter.panjang, lebar: parameter.lebar },
						(err, response) => {
							if (err) return onErr(err);
							resolve({ hasil: response.hasil });
						}
					);
					break;
				case "segitiga":
					client.HitungSegitiga({ alas: parameter.alas, tinggi: parameter.tinggi }, (err, response) => {
						if (err) return onErr(err);
						resolve({ hasil: response.hasil });
					});
					break;
				case "lingkaran":
					client.HitungLingkaran({ jari_jari: parameter.jari_jari }, (err, response) => {
						if (err) return onErr(err);
						resolve({ hasil: response.hasil });
					});
					break;
				default:
					resolve({ error: "Bentuk tidak dikenali" });
			}
		});
	}

	try {
		const promises = payload.map((item) => {
			if (!item || !item.bentuk || !item.parameter) {
				return Promise.resolve({ error: "Item tidak lengkap (butuh bentuk & parameter)" });
			}
			return callGrpc(item.bentuk, item.parameter);
		});

		const results = await Promise.all(promises);
		res.json(results);
	} catch (e) {
		console.error("Error memproses /geometri:", e);
		res.status(500).json({ error: "Terjadi kesalahan internal" });
	}
});

if (cluster.isPrimary) {
	console.log(`Master berjalan di PID: ${process.pid}`);
	startGrpcServer();

	const numCPUs = 4; 
	for (let i = 0; i < numCPUs; i++) cluster.fork();
} else {
	app.listen(3000, () => {
		console.log(`Worker ${process.pid} berjalan di port 3000`);
	});
}
