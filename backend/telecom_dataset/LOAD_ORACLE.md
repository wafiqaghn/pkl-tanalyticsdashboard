# Memasukkan CSV ke Oracle existing

Paket ini cocok dengan DDL APP_SOURCE yang diberikan, tanpa CREATE/DROP/DELETE/TRUNCATE. Seluruh data tetap sintetis. Loader belum dieksekusi pada Oracle pengguna: mapping, CSV dan SQL generation diuji lokal, bukan koneksi/database runtime.

## Cara paling mudah: terminal VS Code + Docker backend

Ekstrak ZIP. Letakkan folder telecom_dataset di dalam backend, sejajar folder app dan docker-compose.yml jika Compose memang berada di backend. Buka terminal di folder tempat Docker Compose proyek berada. Perintah berikut mengasumsikan nama service backend seperti perintah ETL yang sebelumnya digunakan.

```bash
docker compose cp ./telecom_dataset backend:/tmp/telecom_dataset
docker compose exec backend python /tmp/telecom_dataset/load_oracle.py
docker compose exec backend python /tmp/telecom_dataset/load_oracle.py --apply
```

Perintah kedua hanya validasi lokal di container. Perintah ketiga melakukan MERGE ke Oracle dan commit hanya setelah seluruh tabel berhasil serta seluruh key diverifikasi. Jika gagal sebelum commit, rollback seluruh write pada koneksi loader. Jangan menjalankan ETL bersamaan dengan loader.

Loader mengambil settings dari app.core.config.get_settings() yang sama dengan adapter. Working directory container perlu merupakan folder backend tempat app tersedia. Jika muncul ModuleNotFoundError: app, periksa WORKDIR/Dockerfile terlebih dahulu; lokasi WORKDIR tidak diberikan. oracledb sudah menjadi dependency adapter existing. Jangan menginstal versi baru tanpa kebutuhan.

Host Oracle untuk backend container memakai nama service Docker sesuai .env, misalnya oracle; DBeaver laptop biasanya localhost. Loader menggunakan ORACLE_SCHEMA/user/password/DSN/host/port/service existing melalui settings, tanpa kredensial hardcoded. Settings container harus memiliki konfigurasi Oracle meskipun sumber ETL belum dipilih oracle.

## Mapping

- branch: identitas/kode/nama/region/province dipertahankan; semua IS_ACTIVE=1. effective_from/to dan is_synthetic tidak ditulis karena adapter sudah menambahkannya.
- finance: revenue→REVENUE, cogs→COGS, material_take→MATERIAL.
- project: healthy/watchlist/critical→HEALTHY/WATCHLIST/CRITICAL.
- ticket: open/closed→OPEN/CLOSED; timezone timestamp tetap WIB.
- source IDs child dibuat stabil dengan prefix SYN-NFN-V1-. UPDATED_AT memakai SYSTIMESTAMP setiap insert/update supaya tersedia untuk incremental ETL.
- branch MERGE berdasarkan branch_id, project berdasarkan project_code, ticket berdasarkan ticket_code. Source ID project/ticket yang sudah ada tetap dipertahankan pada match. Operations/finance MERGE berdasarkan SOURCE_RECORD_ID. NULL dipertahankan; uang memakai Decimal.

## Data lama dan rerun

BR-001–BR-065 sudah ada: loader **memperbarui nama/region/province dan IS_ACTIVE cabang tersebut** untuk dataset baru. Child seed lama tetap ada. Operations/finance baru punya source ID berbeda dari seed lama, sehingga keduanya akan ikut dihitung bila ETL membaca seluruh source. Jumlah total tabel setelah load dapat lebih besar dari jumlah CSV. Tidak ada pembersihan database otomatis.

Rerun loader pada data ini tidak menambahkan child kedua dengan source ID yang sama. Namun loader bukan mekanisme deduplikasi seed lama berdasarkan tanggal/cabang. Dataset baru tidak menjadi pengganti eksklusif seed lama hanya dengan menjalankan loader. Untuk demo hanya dataset baru, pilih source/warehouse demo terpisah atau tentukan prosedur replacement setelah meninjau migrasi dan import runner existing; jangan melakukan TRUNCATE secara asal. Cabang lama yang menjadi inactive akan diaktifkan oleh mapping ini.

## Setelah Oracle berhasil

DBeaver: buka koneksi APP_SOURCE existing, refresh tabel. Jalankan verify_loaded.sql untuk melihat data baru tanpa mencampurkan semua child lama. Tidak perlu menjalankan 01_schema.sql atau 02_seed.sql lama lagi.

ETL existing:

```bash
docker compose exec backend python -m app.etl.run
```

Pastikan DATA_SOURCE=oracle pada konfigurasi backend. Jika baru mengubah .env, container mungkin perlu dibuat ulang agar env terbaca; pengaturan Compose aktual belum diberikan. Loader hanya menulis Oracle. ETL runner belum diberikan, jadi belum dapat dipastikan apakah rerun ETL memperbarui record/source ID existing atau melewatinya.

## Perhatian mapping Material Take

Adapter yang diberikan hanya .lower(): Oracle MATERIAL akan menjadi **material**, sedangkan prompt dataset menyebut **material_take**. Ini perbedaan kontrak yang perlu dicek di enum/normalizer dan kalkulasi KPI backend sebelum perubahan. Jika backend menggunakan material, mapping existing sudah sesuai. Jika backend hanya menerima material_take, perubahan fetch_financial yang diperlukan adalah:

```python
value = row['transaction_type'].lower()
row['transaction_type'] = 'material_take' if value == 'material' else value
```

Jangan mengubah CHECK Oracle menjadi MATERIAL_TAKE. Jangan mengubah status adapter tanpa memeriksa normalisasi downstream; adapter existing juga mengembalikan uppercase untuk proyek/tiket.
