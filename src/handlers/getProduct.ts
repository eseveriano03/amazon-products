import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { internalError, notFound, ok } from '../lib/response';
import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../lib/dynamodb";
import{withCors } from  "../common/cors";


const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

async function handler(event:APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {

    try {
        
        const productId = event.pathParameters?.id;

        if (!productId) {
            return notFound("El producto no fue encontrado");
        }
      
        const result = await dynamo.send(
            new GetCommand({ TableName: PRODUCTS_TABLE, Key: { productId }})
        );

        if (!result.Item) {
            return notFound("El producto no encontrado");
        }



        return ok({ product: result.Item })

    } catch (error) {
        console.error("Error en getProduct:", error);
        return internalError()
    }

}

export const getProduct = withCors(handler);