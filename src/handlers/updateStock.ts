import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { badRequest, forbidden, created, internalError, notFound, ok } from '../lib/response';
import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../lib/dynamodb";
import{withCors } from  "../common/cors";



const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

async function handler (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {

    try {

        const productId = event.pathParameters?.id;

        if(!productId){
            return notFound("Producto no encontrado")
        }

        const existing = await dynamo.send(
            new GetCommand({
                TableName: PRODUCTS_TABLE,
                Key: {productId}
            })
        )

        if(!existing.Item){
            return notFound("El producto no se encontró.")
        }

        const body = JSON.parse(event.body ?? "{}");

        const {quantity} = body;

        if(quantity === undefined || typeof quantity !== "number" || !Number.isInteger(quantity) || quantity <= 0){
            return badRequest("El stok tiene que ser un número positivo entero.")
        }

        if(existing.Item.stock < quantity){
            return badRequest("insuficiente stock")
        }
        
        const now = new Date().toISOString();

        await dynamo.send(
            new UpdateCommand({
                TableName: PRODUCTS_TABLE,
                Key: { productId },
                UpdateExpression: "SET stock = stock - :quantity, updatedAt = :updatedAt",
                ExpressionAttributeValues: {
                    ":quantity": quantity,
                    ":updatedAt": now
                }
                
            })
        )

        return ok({message: "Producto actualizado exitósamente"});

    } catch (error) {
        console.error("Error en updateProduct:", error);
        return internalError()  
    }

}

export const updateStock = withCors(handler);