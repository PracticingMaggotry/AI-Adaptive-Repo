package com.adaptivelearning.adaptivelearningbackend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Applies an admin's correction to a stored quiz question. The question's type never changes. The corrected
 * question must pass the same structural checks as a freshly generated one ({@link QuestionValidator}), so an edit
 * can never leave a question that cannot be graded.
 */
public final class QuestionEditService {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private QuestionEditService() {}

    /** The editable fields. A null field means "leave unchanged". */
    public static class Edit {
        public String questionText;
        public String hint;
        public String explanation;
        public String optionA, optionB, optionC, optionD;
        public String correctAnswer;
        /** Answer key for the types that keep it in the payload (matching, fill-in-the-blank, essay, sorting, ...). */
        public JsonNode payload;
    }

    public static class InvalidEditException extends RuntimeException {
        public InvalidEditException(String message) { super(message); }
    }

    /** Validates {@code edit} against {@code q} and, only if it is valid, writes it into {@code q}. */
    public static void apply(Question q, Edit edit) {
        String type = q.getType() == null ? "MCQ" : q.getType().toUpperCase(Locale.ROOT);

        String text = edit.questionText == null ? q.getQuestionText() : edit.questionText.trim();
        if (text == null || text.isBlank()) throw new InvalidEditException("The question text cannot be empty.");
        if (type.equals("TRUEFALSE")) text = QuestionTextCleaner.stripTrueFalseLabel(text);

        ObjectNode payload = existingPayload(q);
        String[] options = {q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD()};
        String correct = q.getCorrectAnswer();

        switch (type) {
            case "MCQ", "PRACTICAL" -> {
                boolean practical = type.equals("PRACTICAL");
                options = optionsFrom(edit, options, practical);
                correct = edit.correctAnswer == null ? correct : clean(edit.correctAnswer, practical);
                List<String> listed = new ArrayList<>();
                for (String o : options) if (!o.isBlank()) listed.add(o);
                if (correct == null || correct.isBlank()) throw new InvalidEditException("Choose the correct answer.");
                String match = null;
                for (String o : listed) if (o.equalsIgnoreCase(correct.trim())) { match = o; break; }
                if (match == null) throw new InvalidEditException("The correct answer must match one of the options.");
                correct = match;
                ArrayNode arr = MAPPER.createArrayNode();
                listed.forEach(arr::add);
                payload.set("options", arr);
                payload.put("correctAnswer", correct);
            }
            case "TRUEFALSE" -> {
                String ans = edit.correctAnswer == null ? correct : edit.correctAnswer.trim();
                if (ans == null || !(ans.equalsIgnoreCase("True") || ans.equalsIgnoreCase("False")))
                    throw new InvalidEditException("The answer must be True or False.");
                correct = ans.equalsIgnoreCase("True") ? "True" : "False";
                options = new String[] {"True", "False", null, null};
                payload.put("correctAnswer", correct);
            }
            default -> {
                if (edit.payload != null) {
                    if (!edit.payload.isObject()) throw new InvalidEditException("The answer key must be a JSON object.");
                    payload = ((ObjectNode) edit.payload).deepCopy();
                }
                if (payload.isEmpty()) throw new InvalidEditException("This question has no answer key to edit.");
                if (type.equals("FILLBLANK")) payload.put("mode", "typed");
            }
        }

        ObjectNode check = MAPPER.createObjectNode();
        check.put("type", type);
        check.put("questionText", text);
        check.set("payload", payload);
        // An admin is the authority on the wording, so a fill-in-the-blank excerpt is checked against itself,
        // not against the original handout (which is no longer available here).
        String rejection = QuestionValidator.validate(check, payload.path("excerpt").asText(null));
        if (rejection != null) throw new InvalidEditException(rejection);

        q.setQuestionText(text);
        if (edit.hint != null) q.setHint(edit.hint.trim());
        if (edit.explanation != null) q.setExplanation(edit.explanation.trim());
        if (type.equals("MCQ") || type.equals("PRACTICAL") || type.equals("TRUEFALSE")) {
            q.setOptionA(options[0]);
            q.setOptionB(options[1]);
            q.setOptionC(options[2]);
            q.setOptionD(options[3]);
            q.setCorrectAnswer(correct);
        }
        q.setPayload(payload.toString());
    }

    private static String[] optionsFrom(Edit e, String[] current, boolean practical) {
        String[] given = {e.optionA, e.optionB, e.optionC, e.optionD};
        boolean any = false;
        for (String g : given) if (g != null) any = true;
        String[] src = any ? given : current;
        String[] out = new String[4];
        for (int i = 0; i < 4; i++) out[i] = src[i] == null ? "" : clean(src[i], practical);
        return out;
    }

    private static String clean(String s, boolean practical) {
        String t = s == null ? "" : s.trim();
        return practical ? QuestionParser.normalizePracticalOption(t) : QuestionParser.stripLeadingChoiceLabel(t);
    }

    private static ObjectNode existingPayload(Question q) {
        try {
            if (q.getPayload() != null && !q.getPayload().isBlank()) {
                JsonNode n = MAPPER.readTree(q.getPayload());
                if (n instanceof ObjectNode o) return o;
            }
        } catch (Exception ignored) {
            // an unreadable stored payload is replaced by the edit
        }
        return MAPPER.createObjectNode();
    }
}
