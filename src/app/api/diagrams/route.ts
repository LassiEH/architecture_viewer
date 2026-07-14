import { NextResponse } from "next/server";
import { prisma } from "../../../lib/db";
import { cookies } from "next/headers";

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const cookieStore = await cookies();
        const authSession = cookieStore.get("auth_session")?.value;

        if (!authSession) {
            return NextResponse.json({ error: "Please log in." }, { status: 401 });
        }

        const { groupId } = JSON.parse(authSession);

        const { name, flowData } = body;

        if (!name || !groupId || !flowData) {
            return NextResponse.json(
                { 
                    error: "Missing data",
                    received: { name: !!name, groupId: !!groupId, flowData: !!flowData }
                },
                { status: 400 });
        }

        const newDiagram = await prisma.diagram.create({
            data: {
              name,
              groupId,
              diagramData: flowData,
            },
        });


        return NextResponse.json({ message: "Diagram saved", id: newDiagram.id }, { status: 201 });
    } catch (error) {
        console.error('Failed saving diagram:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}