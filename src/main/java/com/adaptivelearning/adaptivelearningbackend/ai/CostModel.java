package com.adaptivelearning.adaptivelearningbackend.ai;

import java.util.Locale;

/**
 * Converts token usage to money for the admin cost view. It never limits what a student may do. Prices are list prices
 * in USD per million tokens — verify them against the current Anthropic price list before relying on the numbers.
 */
public final class CostModel {
    private CostModel() {}

    /** Micro-dollars so daily totals can be stored and summed as integers. */
    public static long costMicros(String model, long inputTokens, long outputTokens, long cacheReadTokens, long cacheWriteTokens) {
        double inPrice, outPrice;
        String m = model == null ? "" : model.toLowerCase(Locale.ROOT);
        if (m.contains("haiku")) { inPrice = 1.0; outPrice = 5.0; }
        else { inPrice = 3.0; outPrice = 15.0; } // Sonnet; anything unknown is priced like Sonnet (conservative)
        double usd = (inputTokens * inPrice + outputTokens * outPrice
                + cacheReadTokens * inPrice * 0.10 + cacheWriteTokens * inPrice * 1.25) / 1_000_000.0;
        return Math.round(usd * 1_000_000.0);
    }
}
