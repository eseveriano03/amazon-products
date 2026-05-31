import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { badRequest, forbidden, created, internalError, notFound, ok } from '../lib/response';
import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../lib/dynamodb";
import{withCors } from  "../common/cors";



const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {

    try {

        //consguir el producto a actualizar
        const productId = event.pathParameters?.id;

        if (!productId) {
            return notFound("El producto no fue encontrado");
        }

        const callerId = event.requestContext.authorizer?.userId;

        const existing = await dynamo.send(
            new GetCommand({ TableName: PRODUCTS_TABLE, Key: { productId } })
        );

        if (!existing.Item) {
            return notFound("El producto no encontrado");
        }

        if (existing.Item.sellerId !== callerId) {
            return forbidden("Solo puedes actualizar tus propios productos");
        }

        const body = JSON.parse(event.body ?? "{}");

        const { name, description, price, stock } = body;

        if (price !== undefined && (typeof price !== "number" || price < 0)) {
            return badRequest("El precio tine que ser un numero y mayor a 0");
        }

        if (stock !== undefined && (typeof stock !== "number" || stock < 0 || !Number.isInteger(stock))) {
            return badRequest("El stock tine que ser un numero entero y mayor a 0");
        }

        const now = new Date().toISOString();

        const updates: string[] = ["updatedAt = :updatedAt"];
        const expressionAttributesValues: Record<string, unknown> = { ":updatedAt": now };
        const expressionAttributesNames: Record<string, string> = {};

        if (name) {
            updates.push("#name = :name");
            expressionAttributesNames["#name"] = "name";
            expressionAttributesValues[":name"] = name;
        }

        if (description) {
            updates.push("description = :description");
            expressionAttributesValues[":description"] = description;
        }

        if (price !== undefined) {
            updates.push("price = :price");
            expressionAttributesValues[":price"] = price;
        }

        if (stock !== undefined) {
            updates.push("stock = :stock");
            expressionAttributesValues[":stock"] = stock;
        }


        await dynamo.send(
            new UpdateCommand({ 
                TableName: PRODUCTS_TABLE, 
                Key: { productId },
                UpdateExpression: `SET ${updates.join(", ")}`,
                ExpressionAttributeValues: expressionAttributesValues,
                ...(Object.keys(expressionAttributesNames).length > 0 && {
                    ExpressionAttributeNames: expressionAttributesNames
                })
            })
        );
        return ok({message: "Producto actualizado exitósamente"});

    } catch (error) {
        console.error("Error en updateProduct:", error);
        return internalError()  
    }

}

export const updateProduct = withCors(handler);