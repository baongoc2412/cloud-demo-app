const express = require('express');
const { Pool } = require('pg');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 1. Kết nối với Database trên Cloud thông qua biến môi trường
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false } // Bắt buộc khi dùng Cloud DB để bảo mật
});

// 2. Tự động tạo bảng 'tasks' nếu trên Database chưa có
pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL
    )
`).then(() => console.log("Bảng dữ liệu đã sẵn sàng trên Cloud!"))
  .catch(err => console.error("Lỗi tạo bảng:", err));

// 3. Giao diện trang chủ: Hiển thị danh sách công việc từ DB
app.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM tasks ORDER BY id DESC');
        let tasksHtml = result.rows.map(t => `<li style="margin: 10px 0; font-size: 18px;">✅ ${t.title}</li>`).join('');
        
        res.send(`
            <div style="font-family: Arial; max-width: 500px; margin: 50px auto; background: #f9f9f9; padding: 30px; border-radius: 10px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
                <h2 style="color: #333; text-align: center;">Quản lý Công Việc Đám Mây</h2>
                <form action="/add" method="POST" style="display: flex; gap: 10px; margin-bottom: 20px;">
                    <input type="text" name="title" placeholder="Nhập việc cần làm..." required style="flex: 1; padding: 10px; font-size: 16px; border: 1px solid #ccc; border-radius: 5px;">
                    <button type="submit" style="padding: 10px 20px; font-size: 16px; background: #28a745; color: white; border: none; border-radius: 5px; cursor: pointer;">Thêm</button>
                </form>
                <ul style="list-style-type: none; padding: 0;">${tasksHtml}</ul>
            </div>
        `);
    } catch (err) {
        res.send("Đang kết nối Database...");
    }
});

// 4. Xử lý khi người dùng bấm nút "Thêm"
app.post('/add', async (req, res) => {
    if (req.body.title) {
        await pool.query('INSERT INTO tasks (title) VALUES ($1)', [req.body.title]);
    }
    res.redirect('/');
});

// 5. Khởi chạy Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server Cloud đang chạy tại Port ${PORT}`));