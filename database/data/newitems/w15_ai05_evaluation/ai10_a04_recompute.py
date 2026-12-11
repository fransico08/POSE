#!/usr/bin/env python3
"""Independently recompute AI-10 classification metrics from frozen artifacts."""

import argparse
import csv
import hashlib
import json
from pathlib import Path

INTENTS = ["ASK_INFO", "ASK_PRICE", "BOOKING", "COMPLAINT", "OTHER", "PURCHASE_READY", "SUPPORT"]
SENTIMENTS = ["NEGATIVE", "NEUTRAL", "POSITIVE"]
MISSING = "NO_PREDICTION"


def read_jsonl(path):
    raw = path.read_bytes()
    lines = raw.decode("utf-8", errors="strict").splitlines()
    if not lines or any(not line.strip() for line in lines):
        raise ValueError(f"Empty input or blank JSONL row: {path}")
    return [json.loads(line) for line in lines]


def score(gold_values, predicted_values, labels):
    confusion_labels = sorted(set(labels) | set(predicted_values))
    columns = sorted(set(confusion_labels) | {MISSING})
    confusion = {label: {column: 0 for column in columns} for label in labels}
    for gold, predicted in zip(gold_values, predicted_values):
        confusion[gold][predicted] += 1

    classes = {}
    for label in labels:
        support = sum(value == label for value in gold_values)
        predicted_count = sum(value == label for value in predicted_values)
        true_positive = confusion[label].get(label, 0)
        precision = true_positive / predicted_count if predicted_count else 0.0
        recall = true_positive / support if support else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        classes[label] = {
            "support": support,
            "predicted": predicted_count,
            "truePositive": true_positive,
            "precision": precision,
            "recall": recall,
            "f1": f1,
        }

    gold_labels = set(gold_values)
    correct = sum(gold == predicted for gold, predicted in zip(gold_values, predicted_values))
    covered = sum(predicted != MISSING for predicted in predicted_values)
    return {
        "samples": len(gold_values),
        "accuracy": correct / len(gold_values) if gold_values else 0.0,
        "coverage": covered / len(gold_values) if gold_values else 0.0,
        "macroF1": sum(classes[label]["f1"] for label in gold_labels) / len(gold_labels) if gold_labels else 0.0,
        "classes": classes,
        "confusion": confusion,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--gold", type=Path, required=True)
    parser.add_argument("--predictions", type=Path, required=True)
    parser.add_argument("--official-metrics", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    with args.gold.open(encoding="utf-8-sig", newline="") as stream:
        gold_rows = list(csv.DictReader(stream))
    prediction_rows = read_jsonl(args.predictions)
    official = json.loads(args.official_metrics.read_text(encoding="utf-8"))

    gold_by_id = {row["message_id"]: row for row in gold_rows}
    prediction_by_id = {row["sampleId"]: row for row in prediction_rows}
    if len(gold_by_id) != len(gold_rows) or len(prediction_by_id) != len(prediction_rows):
        raise ValueError("Duplicate message/sample IDs")
    if gold_by_id.keys() != prediction_by_id.keys():
        raise ValueError("Gold and prediction IDs do not align exactly")

    ids = sorted(gold_by_id)
    for sample_id in ids:
        gold = gold_by_id[sample_id]
        prediction = prediction_by_id[sample_id]
        if gold["intent"] not in INTENTS or gold["sentiment"] not in SENTIMENTS:
            raise ValueError(f"Invalid gold label for {sample_id}")
        if prediction["goldIntent"] != gold["intent"] or prediction["goldSentiment"] != gold["sentiment"]:
            raise ValueError(f"Prediction artifact gold differs from frozen gold for {sample_id}")

    calculated = {
        "intent": score(
            [gold_by_id[sample_id]["intent"] for sample_id in ids],
            [prediction_by_id[sample_id]["predictedIntent"] or MISSING for sample_id in ids],
            INTENTS,
        ),
        "sentiment": score(
            [gold_by_id[sample_id]["sentiment"] for sample_id in ids],
            [prediction_by_id[sample_id]["predictedSentiment"] or MISSING for sample_id in ids],
            SENTIMENTS,
        ),
    }
    comparisons = {}
    for dimension in ("intent", "sentiment"):
        comparisons[dimension] = {
            metric: {
                "independent": calculated[dimension][metric],
                "official": official[dimension][official_name],
                "absoluteDifference": abs(calculated[dimension][metric] - official[dimension][official_name]),
            }
            for metric, official_name in (("accuracy", "accuracy"), ("coverage", "coverage"), ("macroF1", "macroF1"))
        }

    intent_cm = calculated["intent"]["confusion"]
    output = {
        "scope": {
            "goldRows": len(gold_rows),
            "predictionRows": len(prediction_rows),
            "alignedUniqueIds": len(ids),
            "goldSha256": hashlib.sha256(args.gold.read_bytes()).hexdigest(),
            "predictionSha256": hashlib.sha256(args.predictions.read_bytes()).hexdigest(),
            "missingIntentPredictions": sum(row["predictedIntent"] == MISSING for row in prediction_rows),
            "missingSentimentPredictions": sum(row["predictedSentiment"] == MISSING for row in prediction_rows),
        },
        "independentMetrics": calculated,
        "officialComparison": comparisons,
        "otherErrors": {
            "goldOther": calculated["intent"]["classes"]["OTHER"]["support"],
            "otherCorrect": intent_cm["OTHER"]["OTHER"],
            "otherPredictedAskInfo": intent_cm["OTHER"]["ASK_INFO"],
            "otherMissing": intent_cm["OTHER"][MISSING],
            "askInfoGoldPredictedOther": intent_cm["ASK_INFO"]["OTHER"],
        },
        "method": {
            "missingPrediction": "Counts incorrect in accuracy; retained as NO_PREDICTION confusion column; excluded from coverage; not an F1 label.",
            "macroF1": "Mean over labels present in gold, matching EvalMetrics.calculate at pinned commit.",
            "confusionOrientation": "Rows are gold labels; columns are predicted labels.",
        },
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(output, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
