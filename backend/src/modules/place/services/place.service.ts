import { z } from "zod";

import { AppError } from "../../../common/errors/app-error.js";
import { getGeoapifyApiKey } from "../../../config/geoapify.js";
import { geoapifyPlaceIdSchema } from "../schemas/place.schemas.js";

const placeSchema = z.object({
    place_id: geoapifyPlaceIdSchema,
    name: z.string().nullish(),
    address_line1: z.string().nullish(),
    address_line2: z.string().nullish(),
    formatted: z.string().nullish(),
    city: z.string().nullish(),
    state: z.string().nullish(),
    country: z.string().nullish(),
    datasource: z.object({
        attribution: z.string().nullish(),
        sourcename: z.string().nullish(),
    }).nullish(),
});

const searchResponseSchema = z.object({
    results: z.array(z.unknown()),
});

const detailsResponseSchema = z.object({
    features: z.array(z.object({
        properties: z.looseObject({ feature_type: z.string() }),
    })),
});

function placeUnavailable() {
    return new AppError({
        statusCode: 503,
        code: "PLACE_SERVICE_UNAVAILABLE",
        message: "Place lookup is temporarily unavailable.",
    });
}

function placeNotFound() {
    return new AppError({
        statusCode: 404,
        code: "PLACE_NOT_FOUND",
        message: "The selected place could not be found.",
    });
}

async function requestGeoapify(
    path: "/v1/geocode/autocomplete" | "/v2/place-details",
    params: Record<string, string>,
): Promise<unknown> {
    const url = new URL(path, "https://api.geoapify.com");
    url.search = new URLSearchParams({ ...params, apiKey: getGeoapifyApiKey() }).toString();

    try {
        const response = await fetch(url, {
            signal: AbortSignal.timeout(5000),
            redirect: "error",
        });

        if (path === "/v2/place-details" && (response.status === 400 || response.status === 404)) {
            throw placeNotFound();
        }

        if (!response.ok) {
            throw placeUnavailable();
        }

        return await response.json();
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw placeUnavailable();
    }
}

function toSuggestion(place: z.infer<typeof placeSchema>) {
    const name = place.name || place.address_line1 || place.formatted;

    if (!name) {
        return null;
    }

    const subtitle = place.address_line2 || [place.city, place.state, place.country]
        .filter((part) => part && part !== name)
        .join(", ");
    const source = place.datasource?.attribution || place.datasource?.sourcename;

    return {
        placeId: place.place_id,
        name,
        subtitle,
        attribution: source ? `Powered by Geoapify · ${source}` : "Powered by Geoapify",
    };
}

export async function searchPlaces(query: string) {
    const response = await requestGeoapify("/v1/geocode/autocomplete", {
        text: query,
        format: "json",
        limit: "5",
    });
    const result = searchResponseSchema.safeParse(response);

    if (!result.success) {
        throw placeUnavailable();
    }

    const items = [];

    for (const candidate of result.data.results) {
        const place = placeSchema.safeParse(candidate);

        if (place.success) {
            const suggestion = toSuggestion(place.data);
            if (suggestion) {
                items.push(suggestion);
            }
        }
    }

    return { items };
}

export async function getPlaceDetails(placeId: string) {
    const response = await requestGeoapify("/v2/place-details", {
        id: placeId,
        features: "details",
    });
    const result = detailsResponseSchema.safeParse(response);

    if (!result.success) {
        throw placeUnavailable();
    }

    const feature = result.data.features.find((item) => item.properties.feature_type === "details");
    if (!feature) {
        throw placeNotFound();
    }

    const record = placeSchema.safeParse(feature.properties);
    if (!record.success) {
        throw placeUnavailable();
    }

    const details = record.data;
    const suggestion = toSuggestion(details);
    if (!suggestion) {
        throw placeUnavailable();
    }

    return {
        ...suggestion,
        canonicalPlaceId: details.place_id,
        placeId,
        country: details.country ?? null,
    };
}
