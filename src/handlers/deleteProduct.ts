import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { forbidden, internalError, notFound, ok } from '../lib/response';
import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../lib/dynamodb";
import{withCors } from  "../common/cors";



const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

async function handler (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {

    try {

        const productId = event.pathParameters?.id;

        if (!productId) {
            return notFound("El producto no existe");
        }

        const callerId = event.requestContext.authorizer?.userId;

        const existing = await dynamo.send(
            new GetCommand({ TableName: PRODUCTS_TABLE, Key: { productId } })
        );

        if (!existing.Item) {
            return notFound("El producto no encontrado");
        }

        if (existing.Item.sellerId !== callerId) {
            return forbidden("Solo puedes eliminar tus propios productos");
        }

        await dynamo.send (
            new DeleteCommand({ TableName: PRODUCTS_TABLE, Key: { productId } })
        )

        return ok({ message: "Producto borrado exitósamente" })

    } catch (error) {
        console.error("Error en deleteProduct:", error);
        return internalError()

    }

}

export const deleteProduct = withCors(handler);