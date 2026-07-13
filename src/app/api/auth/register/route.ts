import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/db";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
    try {
        const { email, password, fullName, groupName } = await request.json();

        if (!email || !password || !fullName || !groupName) {
            return NextResponse.json({ error: "Missing required data"}, { status: 400});
        }

        const existingUser = await prisma.user.findUnique({ where: { email }});
        if (existingUser) {
            return NextResponse.json({ error: "Email is registered to a user" }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await prisma.$transaction(async (tx) => {
            const newGroup = await tx.group.create({
                data: { name: groupName },
            });

            const newUser = await tx.user.create({
                data: {
                    email,
                    fullName,
                    password: hashedPassword,
                    groupId: newGroup.id,
                },
            });

            return { user: newUser, group: newGroup };
        });

        return NextResponse.json(
            { message: "User and group created", userId: result.user.id },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error while registering:", error);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}