import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { internalError, ok } from '../lib/response';
import { dynamo } from "../lib/dynamodb";
import { QueryCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import{withCors } from  "../common/cors";


const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {

    try {

        const sellerId = event.pathParameters?.sellerId;

        if (!sellerId) {
            return ok({ products: [] })
        }

        const result = await dynamo.send(
            new QueryCommand({
                TableName: PRODUCTS_TABLE,
                IndexName: "SellerIndex",
                KeyConditionExpression: "sellerId = :sellerId",
                ExpressionAttributeValues: { ":sellerId": sellerId }
            })
        )

        

        return ok({ products: result.Items ?? [] })

    } catch (error) {
        console.error("Error en listAllProducts:", error);
        return internalError()
    }

}

export const listProductsBySeller = withCors(handler);