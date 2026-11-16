# Eksperimen health pada ZIP sintetis

Perintah reproduksi: `python -m app.analytics.health_validation NOTEBOOK_PATH DATASET_ZIP`.
Eksperimen menjalankan hanya cell notebook 1, 2, 10, dan 12 dalam direktori
sementara. Status production dan notebook tidak diubah.

## Hasil kandidat pada fitur notebook

| Entitas | Kandidat | Silhouette | Stabilitas subsampel 80% | ARI terhadap status proyek sumber |
|---|---|---:|---:|---:|
| Cabang | K-Means satu risk score notebook | 0,588 | 0,963 | tidak ada label sumber |
| Cabang | K-Means semua domain | 0,223 | 0,757 | tidak ada label sumber |
| Cabang | K-Means domain terburuk | 0,616 | 0,955 | tidak ada label sumber |
| Proyek | K-Means satu risk score notebook | 0,600 | 0,793 | 0,470 |
| Proyek | K-Means semua domain | 0,392 | 0,910 | 0,618 |
| Proyek | K-Means domain terburuk | 0,590 | 0,971 | 0,392 |

Kandidat hitung indikator yang melewati peringkat 0,7/0,8/0,9 juga diuji.
Untuk proyek, silhouette 0,674/0,615/0,640 dan stabilitas
1,000/0,997/0,986, tetapi ARI terhadap status sumber hanya
0,331/0,307/0,302. Nilai silhouette dari ruang fitur yang berbeda tidak
boleh langsung dipakai untuk menobatkan satu model sebagai paling benar.

## Prototipe indikator dashboard cabang

Tiga variasi ambang sementara untuk 13 indikator menghasilkan silhouette
0,343/0,288/0,405 dan stabilitas 0,750/0,513/0,651. ARI terhadap
cluster notebook hanya 0,041/0,050/0,026. Pada variasi awal, penurunan
register, penurunan provisioning, konversi PI rendah, dan konversi PS rendah
tidak terjadi pada satu cabang pun; material take dianggap tinggi pada semua
65 cabang. MTTR melewati ambang pada 62 cabang. Indikator yang konstan tidak
membantu pemisahan, dan ambang ini belum layak menjadi aturan production.

Keputusan indikator bersifat sementara. COGS dan gross profit adalah turunan
yang berkorelasi dengan revenue/margin; kategori material yang baru dihasilkan
adalah pembagian sintetis dari total, bukan pengamatan independen. Menghitung
semuanya sebagai suara terpisah akan menghitung kondisi yang sama berulang.
Data tidak memiliki target bisnis yang dapat mengesahkan ambang, label status
cabang independen, atau outcome proyek yang tervalidasi. Status proyek sumber
sendiri sintetis, sehingga ARI hanya pembanding lemah. Perlu aturan bisnis
indikator, penanganan nilai kosong, dan validasi outcome sebelum mengganti
status dashboard atau review Qwen.

## Kandidat proyek v2 pada snapshot cutoff

`app.analytics.project_health_v2` memakai enam indikator proyek yang dapat
diturunkan dari riwayat sampai 25 Oktober 2026: gap belanja terhadap progres,
gap waktu terhadap progres, stagnasi progres, selisih laju belanja/progres,
hari lewat tenggat saat belum selesai, dan keterlambatan penyelesaian yang
sudah terjadi. Status sumber proyek tidak menjadi fitur. Model menerapkan
K-Means pada enam peringkat indikator, tanpa merata-ratakannya menjadi satu
skor. Nama status diberikan setelah profil cluster dilihat; tanda anggaran
terlampaui dan tenggat terlampaui ditampilkan terpisah.

Pada ZIP: 110 proyek, 4 memiliki indikator kosong, silhouette 0,328,
stabilitas subsampel 80% 0,903, ukuran cluster 22/36/52. Silhouette untuk
k=2/3/4/5 ialah 0,329/0,328/0,309/0,280. ARI terhadap status proyek sumber
0,311; ini bukan ukuran akurasi karena status sumber sintetis. Riwayat mingguan
sendiri direkonstruksi dari snapshot final. Karena itu v2 ditampilkan sebagai
**profil relatif eksperimental**, berdampingan dengan output notebook, dan
belum dipakai sebagai dasar review Qwen.

## Kandidat cabang v2

`app.analytics.branch_health_v2` memakai 14 indikator terarah dari register,
konversi PI/provisioning/PS, produktivitas, problem, perubahan revenue,
gross margin, intensitas material, severity tiket, SLA, MTTR, backlog, dan
proporsi proyek lewat tenggat. Pecahan COGS/material sintetis tidak dihitung
lagi karena akan menggandakan informasi total. Tidak ada rata-rata tunggal;
K-Means bekerja pada vektor peringkat indikator dan memberi nama status
sesudah profil cluster diperiksa.

Pada ZIP: 65 cabang, tidak ada entitas dengan indikator kosong, silhouette
3 cluster 0,213, stabilitas subsampel 80% 0,804, ukuran cluster 17/22/26.
Silhouette k=2/3/4/5 adalah 0,313/0,213/0,236/0,188. Dua cluster lebih
terpisah daripada tiga, sehingga label tiga status **belum tervalidasi**.
Hasil ini hanya ditampilkan di panel analitik sebagai kandidat, bukan
pengganti Health Score kartu utama atau diagnosis kondisi cabang.
