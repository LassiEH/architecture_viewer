import { NextResponse } from "next/server";
import { prisma } from "../../../lib/db";



export async function POST(request: Request) {
    try {
        const body = await request.json();
        console.log(body)
        const { name, userId, flowData } = body;

        if (!name || !userId || !flowData) {
            return NextResponse.json(
                { 
                    error: "Missing data",
                    received: { name: !!name, userId: !!userId, flowData: !!flowData }
                },
                { status: 400 });
        }

        const newDiagram = await prisma.diagram.create({
            data: {
              name,
              diagramData: flowData,
            },
        });


        return NextResponse.json({ message: "Diagram saved", id: newDiagram.id }, { status: 201 });
    } catch (error) {
        console.error('Failed saving diagram:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}