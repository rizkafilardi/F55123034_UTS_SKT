// Rizka Filardi Toliz_F55123034
async function testExample(body) {
	const res = await fetch("http://localhost:3000/geometri", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	const data = await res.json();
	console.log("request:", body, "=> response:", data);
}

async function run() {
	await testExample({ bentuk: "persegi", parameter: { sisi: 5 } });
	await testExample({ bentuk: "persegi_panjang", parameter: { panjang: 10, lebar: 4 } });
	await testExample({ bentuk: "segitiga", parameter: { alas: 6, tinggi: 4 } });
	await testExample({ bentuk: "lingkaran", parameter: { jari_jari: 3 } });
}

run().catch((e) => console.error(e));
