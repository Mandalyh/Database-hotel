-- -----------------------------------------------------
-- Table Pengguna
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS pengguna (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    no_telp VARCHAR(20),
    jenis_kelamin ENUM('Laki-laki', 'Perempuan', 'Lainnya'),
    role ENUM('pelanggan', 'pemilik', 'admin') NOT NULL DEFAULT 'pelanggan',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------
-- Table Hotel (Hanya Hotel Liliath)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS hotel (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama_hotel VARCHAR(150) NOT NULL DEFAULT 'Hotel Liliath',
    alamat TEXT NOT NULL,
    kota VARCHAR(50) NOT NULL,
    kode_pos VARCHAR(10),
    deskripsi TEXT,
    rating DECIMAL(3,2) DEFAULT 4.9,
    email VARCHAR(100),
    no_telp VARCHAR(20),
    whatsapp VARCHAR(20),
    instagram VARCHAR(100),
    user_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES pengguna(id) ON DELETE CASCADE
);

-- -----------------------------------------------------
-- Table Kamar
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS kamar (
    id INT AUTO_INCREMENT PRIMARY KEY,
    hotel_id INT NOT NULL,
    nomor_kamar VARCHAR(10) NOT NULL,
    lantai INT NOT NULL,
    jenis_kamar VARCHAR(50) NOT NULL,
    harga_per_malam DECIMAL(10,2) NOT NULL,
    kapasitas INT NOT NULL,
    luas_kamar INT,
    fasilitas TEXT,
    deskripsi TEXT,
    foto TEXT,
    status ENUM('tersedia', 'terisi', 'maintenance') DEFAULT 'tersedia',
    FOREIGN KEY (hotel_id) REFERENCES hotel(id) ON DELETE CASCADE
);

-- -----------------------------------------------------
-- Table Fasilitas Hotel
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS fasilitas_hotel (
    id INT AUTO_INCREMENT PRIMARY KEY,
    hotel_id INT NOT NULL,
    nama_fasilitas VARCHAR(100) NOT NULL,
    deskripsi TEXT,
    foto VARCHAR(255),
    FOREIGN KEY (hotel_id) REFERENCES hotel(id) ON DELETE CASCADE
);

-- -----------------------------------------------------
-- Table Reservasi
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS reservasi (
    id INT AUTO_INCREMENT PRIMARY KEY,
    kode_booking VARCHAR(20) UNIQUE NOT NULL,
    pengguna_nama VARCHAR(100) NOT NULL,
    pengguna_email VARCHAR(100) NOT NULL,
    pengguna_telp VARCHAR(20) NOT NULL,
    hotel_id INT NOT NULL,
    kamar_id INT NOT NULL,
    tanggal_checkin DATE NOT NULL,
    tanggal_checkout DATE NOT NULL,
    jumlah_tamu INT NOT NULL,
    jumlah_malam INT NOT NULL,
    total_harga DECIMAL(10,2) NOT NULL,
    permintaan_khusus TEXT,
    status ENUM('pending', 'confirmed', 'cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (hotel_id) REFERENCES hotel(id) ON DELETE CASCADE,
    FOREIGN KEY (kamar_id) REFERENCES kamar(id) ON DELETE CASCADE
);

-- -----------------------------------------------------
-- Table Pembayaran
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS pembayaran (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reservasi_id INT NOT NULL,
    jumlah_bayar DECIMAL(10,2) NOT NULL,
    metode_pembayaran ENUM('credit_card', 'debit_card', 'e-wallet', 'bank_transfer') NOT NULL,
    status_pembayaran ENUM('pending', 'success', 'failed', 'cancel') DEFAULT 'pending',
    tanggal_pembayaran DATETIME,
    FOREIGN KEY (reservasi_id) REFERENCES reservasi(id) ON DELETE CASCADE
);

-- -----------------------------------------------------
-- Insert Data Hotel Liliath
-- -----------------------------------------------------
INSERT INTO hotel (alamat, kota, kode_pos, deskripsi, email, no_telp, whatsapp, instagram) VALUES
('Jl. Pangeran Jayakarta No. 88, Jakarta Selatan', 
'Jakarta', 
'12190', 
'Hotel Liliath adalah destinasi mewah yang menggabungkan kemewahan modern dengan keanggunan klasik. Terletak di jantung Jakarta, hotel kami menawarkan pengalaman menginap yang tak terlupakan dengan pemandangan kota yang memukau, layanan bintang lima, dan fasilitas kelas dunia.', 
'reservation@hotelliliath.com', 
'021-5555-6666',
'6281234567890',
'@hotelliliath');

-- -----------------------------------------------------
-- Insert Data Kamar (Dengan Nomor dan Lantai)
-- -----------------------------------------------------
INSERT INTO kamar (hotel_id, nomor_kamar, lantai, jenis_kamar, harga_per_malam, kapasitas, luas_kamar, fasilitas, deskripsi, foto, status) VALUES
-- Deluxe Rooms (Lantai 5-8)
(1, '501', 5, 'Deluxe Room', 850000, 2, 35, 'King Size Bed, AC, Smart TV 55", Wi-Fi Ultra Speed, Minibar, Coffee Maker, Safe Box, Balkon Pribadi', 'Kamar Deluxe kami menawarkan kenyamanan maksimal dengan desain interior modern minimalis. Nikmati pemandangan kota Jakarta dari balkon pribadi Anda.', 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800', 'tersedia'),
(1, '502', 5, 'Deluxe Room', 850000, 2, 35, 'King Size Bed, AC, Smart TV 55", Wi-Fi Ultra Speed, Minibar, Coffee Maker, Safe Box, Balkon Pribadi', 'Kamar Deluxe dengan desain modern dan pemandangan kota yang menakjubkan.', 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800', 'tersedia'),
(1, '601', 6, 'Deluxe Room', 850000, 2, 35, 'King Size Bed, AC, Smart TV 55", Wi-Fi Ultra Speed, Minibar, Coffee Maker, Safe Box, Balkon Pribadi', 'Kamar Deluxe dengan kenyamanan premium dan fasilitas lengkap.', 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800', 'tersedia'),

-- Executive Suites (Lantai 12-15)
(1, '1201', 12, 'Executive Suite', 1500000, 3, 65, 'King Size Bed, Ruang Tamu Terpisah, AC, Smart TV 65", Wi-Fi Ultra Speed, Minibar Premium, Nespresso Machine, Safe Box, Bathtub & Rain Shower, Balkon dengan View Premium', 'Suite Executive dirancang untuk para eksekutif yang menghargai ruang dan privasi. Dengan ruang tamu terpisah dan area kerja yang luas.', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800', 'tersedia'),
(1, '1202', 12, 'Executive Suite', 1500000, 3, 65, 'King Size Bed, Ruang Tamu Terpisah, AC, Smart TV 65", Wi-Fi Ultra Speed, Minibar Premium, Nespresso Machine, Safe Box, Bathtub & Rain Shower, Balkon dengan View Premium', 'Suite Executive dengan pemandangan spektakuler dan fasilitas mewah.', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800', 'tersedia'),
(1, '1301', 13, 'Executive Suite', 1500000, 3, 65, 'King Size Bed, Ruang Tamu Terpisah, AC, Smart TV 65", Wi-Fi Ultra Speed, Minibar Premium, Nespresso Machine, Safe Box, Bathtub & Rain Shower, Balkon dengan View Premium', 'Suite Executive dengan interior mewah dan ruang tamu yang luas.', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800', 'tersedia'),

-- Presidential Suites (Lantai 20-22 - Top Floor)
(1, '2001', 20, 'Presidential Suite', 3500000, 4, 120, 'Master Bedroom dengan King Size Bed, 2 Guest Bedrooms, Ruang Makan Pribadi, Ruang Tamu Mewah, Dapur Mini, 2 Bathrooms dengan Jacuzzi, AC Multi-Zone, Smart TV 75", Wi-Fi Ultra Speed, Bar Pribadi, Butler Service 24/7, Private Terrace dengan Infinity Pool', 'Presidential Suite adalah puncak kemewahan di Hotel Liliath. Dengan kolam renang infinity pribadi dan pemandangan 360 derajat kota Jakarta.', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800', 'tersedia'),
(1, '2101', 21, 'Presidential Suite', 3500000, 4, 120, 'Master Bedroom dengan King Size Bed, 2 Guest Bedrooms, Ruang Makan Pribadi, Ruang Tamu Mewah, Dapur Mini, 2 Bathrooms dengan Jacuzzi, AC Multi-Zone, Smart TV 75", Wi-Fi Ultra Speed, Bar Pribadi, Butler Service 24/7, Private Terrace dengan Infinity Pool', 'Presidential Suite dengan kemewahan tanpa batas dan layanan butler pribadi 24 jam.', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800', 'tersedia'),
(1, '2201', 22, 'Presidential Suite', 3500000, 4, 120, 'Master Bedroom dengan King Size Bed, 2 Guest Bedrooms, Ruang Makan Pribadi, Ruang Tamu Mewah, Dapur Mini, 2 Bathrooms dengan Jacuzzi, AC Multi-Zone, Smart TV 75", Wi-Fi Ultra Speed, Bar Pribadi, Butler Service 24/7, Private Terrace dengan Infinity Pool', 'Presidential Suite di lantai tertinggi dengan pemandangan terbaik dan fasilitas eksklusif.', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800', 'tersedia');

-- -----------------------------------------------------
-- Insert Fasilitas Hotel (Dengan Gambar)
-- -----------------------------------------------------
INSERT INTO fasilitas_hotel (hotel_id, nama_fasilitas, deskripsi, foto) VALUES
(1, 'Infinity Rooftop Pool', 'Kolam renang rooftop dengan pemandangan 360 derajat kota Jakarta. Dilengkapi dengan poolside bar dan cabana pribadi untuk relaksasi maksimal.', 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=800'),
(1, 'Liliath Spa & Wellness', 'Spa mewah dengan treatment signature menggunakan produk organik premium. Tersedia sauna, steam room, jacuzzi, dan berbagai treatment eksklusif.', 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800'),
(1, 'Fine Dining Restaurant', 'Restoran bintang Michelin dengan menu fusion Asia-Eropa oleh Chef internasional. Open kitchen concept dengan wine cellar premium berisi 500+ label wine terbaik.', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800'),
(1, 'Sky Bar & Lounge', 'Bar eksklusif di lantai 25 dengan koleksi wine dan cocktail premium. Live jazz music setiap malam dengan pemandangan sunset yang memukau.', 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800'),
(1, 'Fitness Center 24/7', 'Gym modern dengan peralatan Technogym terlengkap, personal trainer profesional, dan kelas yoga & pilates gratis setiap hari.', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800'),
(1, 'Business Center & Meeting Rooms', 'Ruang meeting dengan teknologi presentasi terkini, high-speed internet, dan layanan concierge bisnis untuk kesuksesan bisnis Anda.', 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800'),
(1, 'Concierge Service Premium', 'Layanan concierge 24/7 untuk membantu segala kebutuhan Anda dari reservasi restoran hingga city tour pribadi dengan panduan berpengalaman.', 'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?w=800'),
(1, 'Valet Parking', 'Layanan valet parking gratis dengan area parkir aman dan luas. Cuci mobil gratis untuk tamu menginap.', 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?w=800');

-- -----------------------------------------------------
-- Data Pengguna
-- -----------------------------------------------------
INSERT INTO pengguna (nama, email, password_hash, no_telp, jenis_kelamin, role) VALUES
('Admin Liliath', 'admin@hotelliliath.com', SHA2('Liliath2025', 256), '081234567890', 'Laki-laki', 'admin');