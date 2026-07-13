import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/db";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
    try {
        const { email, password } = await request.json();

        if (!email || !password) {
            return NextResponse.json({ error: "Enter email and password" }, { status: 400 });
        }

        const user = await prisma.user.findUnique({
            where: { email },
            include: { group: true },
        });

        if (!user) {
            return NextResponse.json({ error: "Invalid user credentials" }, { status: 401 });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
        }

        const response = NextResponse.json({
            message: "Login succesful",
            user: {
                id: user.id,
                email: user.email,
                fullName: user.fullName,
                group: user.group,
            },
        });

        response.cookies.set({
            name: "auth_session",
            value: JSON.stringify({ userId: user.id, groupId: user.groupId}),
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/",
            maxAge: 60 * 60 * 24 * 7,
        });

        return response;
    } catch (error) {
        console.error("Login error:", error);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}