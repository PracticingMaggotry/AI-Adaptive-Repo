package com.adaptivelearning.adaptivelearningbackend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class QuestionEditServiceTest {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private static Question mcq() {
        Question q = new Question();
        q.setType("MCQ");
        q.setQuestionText("What does ATP store?");
        q.setOptionA("Energy");
        q.setOptionB("Water");
        q.setOptionC("Oxygen");
        q.setOptionD("Protein");
        q.setCorrectAnswer("Energy");
        q.setHint("Think energy currency");
        q.setExplanation("ATP stores usable energy.");
        q.setPayload("{\"options\":[\"Energy\",\"Water\",\"Oxygen\",\"Protein\"],\"correctAnswer\":\"Energy\"}");
        return q;
    }

    @Test
    void mcqEditUpdatesTextOptionsAnswerAndPayloadTogether() throws Exception {
        Question q = mcq();
        QuestionEditService.Edit e = new QuestionEditService.Edit();
        e.questionText = "  What does ATP mainly store?  ";
        e.optionB = "Chemical energy";
        e.correctAnswer = "chemical energy";
        e.explanation = "Corrected.";

        QuestionEditService.apply(q, e);

        assertEquals("What does ATP mainly store?", q.getQuestionText());
        assertEquals("Chemical energy", q.getOptionB());
        assertEquals("Chemical energy", q.getCorrectAnswer());
        assertEquals("Corrected.", q.getExplanation());
        assertEquals("Think energy currency", q.getHint());
        JsonNode payload = MAPPER.readTree(q.getPayload());
        assertEquals("Chemical energy", payload.path("correctAnswer").asText());
        assertEquals("Chemical energy", payload.path("options").get(1).asText());
        assertEquals(4, payload.path("options").size());
    }

    @Test
    void anAnswerThatIsNotAnOptionIsRejectedAndNothingChanges() {
        Question q = mcq();
        QuestionEditService.Edit e = new QuestionEditService.Edit();
        e.questionText = "Changed";
        e.correctAnswer = "Helium";

        assertThrows(QuestionEditService.InvalidEditException.class, () -> QuestionEditService.apply(q, e));
        assertEquals("What does ATP store?", q.getQuestionText());
        assertEquals("Energy", q.getCorrectAnswer());
    }

    @Test
    void anEmptyQuestionTextIsRejected() {
        Question q = mcq();
        QuestionEditService.Edit e = new QuestionEditService.Edit();
        e.questionText = "   ";
        assertThrows(QuestionEditService.InvalidEditException.class, () -> QuestionEditService.apply(q, e));
    }

    @Test
    void trueFalseAnswerIsNormalisedAndOtherValuesRejected() throws Exception {
        Question q = new Question();
        q.setType("TRUEFALSE");
        q.setQuestionText("ATP stores energy.");
        q.setCorrectAnswer("True");
        q.setPayload("{\"correctAnswer\":\"True\"}");

        QuestionEditService.Edit e = new QuestionEditService.Edit();
        e.correctAnswer = "false";
        QuestionEditService.apply(q, e);
        assertEquals("False", q.getCorrectAnswer());
        assertEquals("False", MAPPER.readTree(q.getPayload()).path("correctAnswer").asText());

        QuestionEditService.Edit bad = new QuestionEditService.Edit();
        bad.correctAnswer = "maybe";
        assertThrows(QuestionEditService.InvalidEditException.class, () -> QuestionEditService.apply(q, bad));
    }

    @Test
    void essayKeepsItsRubricInThePayloadAndMustStillHaveOne() throws Exception {
        Question q = new Question();
        q.setType("ESSAY");
        q.setQuestionText("Explain ATP.");
        q.setPayload("{\"rubric\":[\"Mentions energy\"]}");

        QuestionEditService.Edit e = new QuestionEditService.Edit();
        e.payload = MAPPER.readTree("{\"rubric\":[\"Mentions energy\",\"Mentions phosphate groups\"]}");
        QuestionEditService.apply(q, e);
        assertEquals(2, MAPPER.readTree(q.getPayload()).path("rubric").size());

        QuestionEditService.Edit empty = new QuestionEditService.Edit();
        empty.payload = MAPPER.readTree("{\"rubric\":[]}");
        assertThrows(QuestionEditService.InvalidEditException.class, () -> QuestionEditService.apply(q, empty));
        assertEquals(2, MAPPER.readTree(q.getPayload()).path("rubric").size());
    }
}
