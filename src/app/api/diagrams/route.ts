import { NextResponse } from "next/server";
import { prisma } from "../../../lib/db";
import { cookies } from "next/headers";

export async function GET() {
    try {
        const cookieStore = await cookies();
        const authSession = cookieStore.get("auth_session")?.value;

        if (!authSession) {
            return NextResponse.json({ error: "Please log in."}, { status: 401 });
        }

        const { groupId } = JSON.parse(authSession);

        const diagrams = await prisma.diagram.findMany({
            where: { groupId },
            orderBy: { updatedAt: 'desc' }
        });

        return NextResponse.json(diagrams);
    } catch (error) {
        console.error("Failed fetching diagrams:", error);
        return NextResponse.json({ error: "Internal server Error" }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const cookieStore = await cookies();
        const authSession = cookieStore.get("auth_session")?.value;

        if (!authSession) {
            return NextResponse.json({ error: "Please log in." }, { status: 401 });
        }

        const { groupId } = JSON.parse(authSession);

        const { id, name, flowData } = body;

        if (!name || !groupId || !flowData) {
            return NextResponse.json(
                { 
                    error: "Missing data",
                    received: { name: !!name, groupId: !!groupId, flowData: !!flowData }
                },
                { status: 400 });
        }

        let savedDiagram;

        if (id) {
            savedDiagram = await prisma.diagram.update({
                where: { id, groupId },
                data: {
                    name, diagramData: flowData
                }
            });
        } else {
            savedDiagram = await prisma.diagram.create({
                data: {
                    name, groupId, diagramData: flowData
                }
            });
        }

        return NextResponse.json({ 
            message: id ? 'Diagram updated' : 'Diagram created', 
            id: savedDiagram.id 
        }, { status: 200 });
    } catch (error) {
        console.error('Failed saving diagram:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Missing diagram ID' }, { status: 400 });
        }

        const cookieStore = await cookies();
        const authSession = cookieStore.get('auth_session')?.value;

        if (!authSession) {
            return NextResponse.json({ error: "Please log in." }, { status: 401 });
        }

        const { groupId } = JSON.parse(authSession);

        await prisma.diagram.delete({
            where: {
                id,
                groupId
            }
        })

        return NextResponse.json({ message: 'Diagram deleted' }, { status: 200 });
    } catch (error) {
        console.error('Failed saving diagmram');
        return NextResponse.json({ error: "Internal server Error" }, { status: 500 });
    }
}