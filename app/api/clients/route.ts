import{NextResponse}from"next/server";
import{prisma}from"@/lib/prisma";
import{currentUserId}from"@/lib/auth";


export async function GET(){const userId=
    await currentUserId();if(!userId)
        return NextResponse.json({error:"Unauthorized"},{status:401});
    return NextResponse.json(await(prisma as any).client.findMany({
        where:{userId},
        orderBy:{createdAt:"desc"},
        include:{}}));
    
    }export async function POST(r:Request){const userId=await currentUserId();
        
        if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});const b=await r.json();if(b.invoiceId==="")delete b.invoiceId;if(b.amount!==undefined)b.amount=Number(b.amount);const row=await(prisma as any).client.create({data:{...b,userId}}); return NextResponse.json(row);}
