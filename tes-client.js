// Rizka Filardi Toliz_F55123034
async function testArray() {
	const body = [
		{ bentuk: "persegi", parameter: { sisi: 5 } },
		{ bentuk: "persegi_panjang", parameter: { panjang: 10, lebar: 4 } },
		{ bentuk: "segitiga", parameter: { alas: 6, tinggi: 4 } },
		{ bentuk: "lingkaran", parameter: { jari_jari: 3 } }
	];

	const res = await fetch("http://localhost:3000/geometri", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	const data = await res.json();
	console.log("response:", data);
}

testArray().catch((e) => console.error(e));
