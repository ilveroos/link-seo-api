package com.ilvero.aegis;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;

public class AegisCoreEngine {

    public static double calculateShannonEntropy(String input) {
        if (input == null || input.isEmpty()) return 0.0;
        Map<Character, Integer> freq = new HashMap<>();
        for (char c : input.toCharArray()) {
            freq.put(c, freq.getOrDefault(c, 0) + 1);
        }
        double len = input.length();
        double entropy = 0.0;
        for (int count : freq.values()) {
            double p = count / len;
            entropy -= p * (Math.log(p) / Math.log(2));
        }
        return Math.round(entropy * 100.0) / 100.0;
    }

    public static String sha256Hex(String input) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
        return bytesToHex(hash);
    }

    public static String hmacSha256Hex(String secret, String message) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        SecretKeySpec keySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        mac.init(keySpec);
        return bytesToHex(mac.doFinal(message.getBytes(StandardCharsets.UTF_8)));
    }

    public static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) return false;
        byte[] ba = a.getBytes(StandardCharsets.UTF_8);
        byte[] bb = b.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(ba, bb);
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    public static void main(String[] args) throws Exception {
        String sample = args.length > 0 ? args[0] : "Ilvero_WhiteHat_Aegis_v5!#2026";
        String secret = args.length > 1 ? args[1] : "aegis-whitehat-secret";
        String sigA = hmacSha256Hex(secret, sample);
        String sigB = hmacSha256Hex(secret, sample);

        System.out.println("{");
        System.out.println("  \"engine\": \"Ilvero AegisCore Java Engine v5.0\",");
        System.out.println("  \"shannonEntropy\": " + calculateShannonEntropy(sample) + ",");
        System.out.println("  \"sha256\": \"" + sha256Hex(sample) + "\",");
        System.out.println("  \"hmacConstantTimeVerified\": " + constantTimeEquals(sigA, sigB));
        System.out.println("}");
    }
}