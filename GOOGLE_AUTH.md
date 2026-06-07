# Google Authentication Setup

1. Tao OAuth 2.0 Client ID loai **Web application** trong Google Cloud Console.
2. Them `http://localhost:5173` vao **Authorized JavaScript origins**.
3. Dat cung Client ID vao hai file:

```env
# backend/.env
GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com

# frontend/.env
VITE_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

4. Cap nhat database va Prisma Client:

```bash
cd backend
npx prisma migrate dev
npx prisma generate
```

Tai khoan Google moi duoc tao voi vai tro `PATIENT`. Tai khoan hien co se duoc
lien ket theo email sau khi Google xac minh email.
