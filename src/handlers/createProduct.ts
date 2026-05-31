import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { badRequest, forbidden, created, internalError } from '../lib/response';
import { QueryCommand, PutCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../lib/dynamodb";
import { Product } from "../types/product";
import { v4 as uuidv4 } from "uuid";
import{withCors } from  "../common/cors";

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

async function handler(event:APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {

    try {
        
        //consguir el callerID y el role

        const callerId = event.requestContext.authorizer?.userId;
        const callerRole = event.requestContext.authorizer?.role;

        if (callerRole !== "seller") {
            return forbidden("Solo los vendedores p ueden crear productos");
        }

        const body = JSON.parse(event.body ?? "{}");
        const { name, description, price, stock } = body;

        if (!name || !description || !price || !stock) {
            return badRequest("Se requuieren todo los elementos para crear un producto");
        }

        if (typeof price !== "number" || price < 0) {
            return badRequest("El precio tine que ser un numero y mayor a 0");
        }

        if (typeof stock !== "number" || stock < 0 || !Number.isInteger(stock)) {
            return badRequest("El stock tine que ser un numero entero y mayor a 0");
        }

        const now = new Date().toISOString();

        const product: Product = {
            productId: uuidv4(),
            sellerId: callerId!,
            name,
            description,
            price,
            stock,
            createdAt: now,
            updatedAt: now
        }

        await dynamo.send(
            new PutCommand({TableName: PRODUCTS_TABLE, Item: product})
        )

        return created(product);

    } catch (error) {
        console.error("Error en createProduct:", error);
        return internalError()
    }

}

export const createProduct = withCors(handler);