/*
 * Puzzle Solver
 *
 * Завдання:
 * Побудувати найдовшу можливу послідовність
 * шестизначних фрагментів, у якій останні
 * дві цифри попереднього фрагмента збігаються
 * з першими двома цифрами наступного.
 *
 * Використані методи:
 * - побудова орієнтованого графа;
 * - жадібний алгоритм (Greedy);
 * - Beam Search.
 */

const fs = require("fs");

class Vertex {

    constructor(id) {

        this.id = id;

        this.outEdges = [];
        this.inEdges = [];
    }

    getOutDegree() {

        return this.outEdges.reduce(
            (count, edge) =>
                count + (!edge.deleted ? 1 : 0),
            0
        );
    }

    getInDegree() {

        return this.inEdges.reduce(
            (count, edge) =>
                count + (!edge.deleted ? 1 : 0),
            0
        );
    }

    getBalance() {

        return (
            this.getOutDegree() -
            this.getInDegree()
        );
    }
}

class Edge {

    constructor(from, to, fragment) {

        this.from = from;
        this.to = to;
        this.fragment = fragment;

        this.used = false;
        this.deleted = false;
    }
}

class PuzzleSolver {

    constructor(fileName) {

        this.fileName = fileName;

        this.fragments = [];

        this.vertices = new Map();
        this.edges = [];
    }

    loadData() {

        const data =
            fs.readFileSync(
                this.fileName,
                "utf8"
            );

        this.fragments = data
            .trim()
            .split(/\r?\n/)
            .map(line => line.trim())
            .filter(line => line.length > 0);

        console.log(
            `Loaded ${this.fragments.length} fragments.`
        );
    }

    buildGraph() {

        this.vertices.clear();
        this.edges = [];

        for (const fragment of this.fragments) {

            const from =
                fragment.slice(0, 2);

            const to =
                fragment.slice(-2);

            if (!this.vertices.has(from)) {

                this.vertices.set(
                    from,
                    new Vertex(from)
                );
            }

            if (!this.vertices.has(to)) {

                this.vertices.set(
                    to,
                    new Vertex(to)
                );
            }

            const edge =
                new Edge(
                    from,
                    to,
                    fragment
                );

            this.edges.push(edge);

            this.vertices
                .get(from)
                .outEdges
                .push(edge);

            this.vertices
                .get(to)
                .inEdges
                .push(edge);
        }

    console.log(
    `Graph vertices: ${this.vertices.size}`
);

    console.log(
    `Graph edges: ${this.edges.length}`
);
    }

    resetEdges() {

        for (const edge of this.edges) {

            edge.used = false;
        }
    }

        greedy() {

        let bestChain = [];

        for (
            const start
            of this.vertices.values()
        ) {

            this.resetEdges();

            const chain = [];

            let current = start;

            while (true) {

                let bestEdge = null;
                let bestDegree = -1;

                for (
                    const edge
                    of current.outEdges
                ) {

                    if (
                        edge.deleted ||
                        edge.used
                    ) {
                        continue;
                    }

                    const next =
                        this.vertices.get(
                            edge.to
                        );

                    const degree =
                        next.getOutDegree();

                    if (
                        degree >
                        bestDegree
                    ) {

                        bestDegree =
                            degree;

                        bestEdge =
                            edge;
                    }
                }

                if (!bestEdge) {
                    break;
                }

                bestEdge.used = true;

                chain.push(
                    bestEdge.fragment
                );

                current =
                    this.vertices.get(
                        bestEdge.to
                    );
            }

            if (
                chain.length >
                bestChain.length
            ) {

                bestChain =
                    chain;
            }
        }

        this.resetEdges();

        return bestChain;
    }

smartDFS() {

    const startedAt = Date.now();

    const activeEdges = this.edges.filter(
        edge => !edge.deleted
    );

    if (activeEdges.length === 0) {
        return [];
    }

    /*
     * Максимальная возможная глубина поиска
     * зависит от числа фрагментов во входном файле.
     */
    const maxGenerations =
        activeEdges.length;

    /*
     * Адаптивная ширина луча.
     */
    const beamWidth = Math.min(
        18000,
        Math.max(
            2000,
            activeEdges.length * 150
        )
    );

    /*
     * Стабильный хеш строки.
     * Используется вместо Math.random().
     */
    const stringHash = value => {

        const text = String(value);

        let hash = 2166136261;

        for (
            let index = 0;
            index < text.length;
            index++
        ) {

            hash ^=
                text.charCodeAt(index);

            hash = Math.imul(
                hash,
                16777619
            );
        }

        return hash >>> 0;
    };

    /*
     * Каждому ребру назначаем отдельный бит.
     * Маска BigInt хранит использованные рёбра.
     */
    const edgeBits = new Map();

    for (
        let index = 0;
        index < activeEdges.length;
        index++
    ) {

        edgeBits.set(
            activeEdges[index],
            1n << BigInt(index)
        );
    }

    /*
     * Сохраняем отсортированные исходящие рёбра
     * каждой вершины.
     */
    const outgoing = new Map();

    for (
        const vertex
        of this.vertices.values()
    ) {

        const edges = vertex.outEdges
            .filter(
                edge => !edge.deleted
            )
            .sort((first, second) => {

                const fragmentDifference =
                    String(
                        first.fragment
                    ).localeCompare(
                        String(
                            second.fragment
                        )
                    );

                if (
                    fragmentDifference !== 0
                ) {
                    return fragmentDifference;
                }

                const fromDifference =
                    String(
                        first.from
                    ).localeCompare(
                        String(
                            second.from
                        )
                    );

                if (
                    fromDifference !== 0
                ) {
                    return fromDifference;
                }

                return String(
                    first.to
                ).localeCompare(
                    String(second.to)
                );
            });

        outgoing.set(
            vertex.id,
            edges
        );
    }

    /*
     * Все вершины, из которых можно начать цепочку.
     */
    const starts = [
        ...this.vertices.values()
    ]
        .filter(vertex => {

            const edges =
                outgoing.get(vertex.id);

            return (
                edges &&
                edges.length > 0
            );
        })
        .sort((first, second) => {

            const firstOutgoing =
                outgoing.get(
                    first.id
                )?.length || 0;

            const secondOutgoing =
                outgoing.get(
                    second.id
                )?.length || 0;

            if (
                firstOutgoing !==
                secondOutgoing
            ) {

                return (
                    secondOutgoing -
                    firstOutgoing
                );
            }

            return String(
                first.id
            ).localeCompare(
                String(second.id)
            );
        });

    /*
     * Количество доступных исходящих рёбер
     * после применения маски usedMask.
     */
    const countAvailable = (
        vertexId,
        usedMask
    ) => {

        const edges =
            outgoing.get(vertexId) || [];

        let available = 0;

        for (const edge of edges) {

            const bit =
                edgeBits.get(edge);

            if (
                (usedMask & bit) === 0n
            ) {
                available++;
            }
        }

        return available;
    };

    /*
     * Детерминированное число для ранжирования.
     * Одинаковые данные всегда дают одинаковый
     * порядок поиска и одинаковый результат.
     */
    const getDeterministicNoise = (
        usedMask,
        vertexId,
        fragment
    ) => {

        const vertexHash =
            BigInt(
                stringHash(vertexId)
            );

        const fragmentHash =
            BigInt(
                stringHash(fragment)
            );

        let value =
            usedMask ^
            (vertexHash << 17n) ^
            (fragmentHash << 7n);

        value ^= value >> 33n;

        value *=
            0xff51afd7ed558ccdn;

        value ^= value >> 33n;

        value *=
            0xc4ceb9fe1a85ec53n;

        value ^= value >> 33n;

        return (
            Number(value & 255n) %
            251
        );
    };

    /*
     * Стабильное сравнение двух цепочек.
     */
    const compareChains = (
        firstChain,
        secondChain
    ) => {

        const minimumLength =
            Math.min(
                firstChain.length,
                secondChain.length
            );

        for (
            let index = 0;
            index < minimumLength;
            index++
        ) {

            const difference =
                String(
                    firstChain[index]
                ).localeCompare(
                    String(
                        secondChain[index]
                    )
                );

            if (difference !== 0) {
                return difference;
            }
        }

        return (
            firstChain.length -
            secondChain.length
        );
    };

    /*
     * Создание начального луча.
     * Каждое ребро рассматривается как
     * возможный первый фрагмент цепочки.
     */
    let beam = [];

    for (const start of starts) {

        const startEdges =
            outgoing.get(start.id) || [];

        for (const edge of startEdges) {

            const nextVertex =
                this.vertices.get(edge.to);

            if (!nextVertex) {
                continue;
            }

            const bit =
                edgeBits.get(edge);

            const futureOptions =
                countAvailable(
                    nextVertex.id,
                    bit
                );

            const balance =
                Math.abs(
                    nextVertex.getBalance()
                );

            const noise =
                getDeterministicNoise(
                    bit,
                    nextVertex.id,
                    edge.fragment
                );

            const score =
                100000 -
                futureOptions * 100 -
                balance +
                noise;

            beam.push({
                vertex: nextVertex,
                usedMask: bit,
                chain: [edge.fragment],
                length: 1,
                score
            });
        }
    }

    /*
     * Стабильная сортировка начального луча.
     */
    beam.sort((first, second) => {

        if (
            first.score !==
            second.score
        ) {

            return (
                second.score -
                first.score
            );
        }

        const vertexDifference =
            String(
                first.vertex.id
            ).localeCompare(
                String(second.vertex.id)
            );

        if (vertexDifference !== 0) {
            return vertexDifference;
        }

        const maskDifference =
            first.usedMask
                .toString(36)
                .localeCompare(
                    second.usedMask
                        .toString(36)
                );

        if (maskDifference !== 0) {
            return maskDifference;
        }

        return compareChains(
            first.chain,
            second.chain
        );
    });

    if (beam.length > beamWidth) {
        beam.length = beamWidth;
    }

    let bestChain = [];
    let generation = 0;

    /*
     * Основной цикл Beam Search.
     */
    while (
        beam.length > 0 &&
        generation < maxGenerations
    ) {

        generation++;

        /*
         * Для одинаковой текущей вершины
         * и одинаковой маски использованных рёбер
         * оставляем только лучшее состояние.
         */
        const seen = new Map();

        for (const state of beam) {

            if (
                state.length >
                bestChain.length
            ) {

                bestChain =
                    state.chain;
            }

            /*
             * Все рёбра уже использованы.
             * Улучшить результат невозможно.
             */
            if (
                bestChain.length ===
                activeEdges.length
            ) {
                break;
            }

            const availableEdges =
                outgoing.get(
                    state.vertex.id
                ) || [];

            const candidates = [];

            for (
                const edge
                of availableEdges
            ) {

                const bit =
                    edgeBits.get(edge);

                if (
                    (state.usedMask & bit) !==
                    0n
                ) {
                    continue;
                }

                const nextVertex =
                    this.vertices.get(edge.to);

                if (!nextVertex) {
                    continue;
                }

                const nextMask =
                    state.usedMask | bit;

                const futureOptions =
                    countAvailable(
                        nextVertex.id,
                        nextMask
                    );

                const balance =
                    Math.abs(
                        nextVertex.getBalance()
                    );

                const noise =
                    getDeterministicNoise(
                        nextMask,
                        nextVertex.id,
                        edge.fragment
                    );

                candidates.push({
                    edge,
                    nextVertex,
                    nextMask,
                    futureOptions,
                    balance,
                    noise
                });
            }

            /*
             * Стабильное ранжирование продолжений.
             */
            candidates.sort((
                first,
                second
            ) => {

                if (
                    first.futureOptions !==
                    second.futureOptions
                ) {

                    return (
                        first.futureOptions -
                        second.futureOptions
                    );
                }

                if (
                    first.balance !==
                    second.balance
                ) {

                    return (
                        first.balance -
                        second.balance
                    );
                }

                if (
                    first.noise !==
                    second.noise
                ) {

                    return (
                        second.noise -
                        first.noise
                    );
                }

                const fragmentDifference =
                    String(
                        first.edge.fragment
                    ).localeCompare(
                        String(
                            second.edge.fragment
                        )
                    );

                if (
                    fragmentDifference !== 0
                ) {
                    return fragmentDifference;
                }

                return String(
                    first.nextVertex.id
                ).localeCompare(
                    String(
                        second.nextVertex.id
                    )
                );
            });

            /*
             * Создание новых состояний.
             */
            for (
                const candidate
                of candidates
            ) {

                const nextLength =
                    state.length + 1;

                const score =
                    nextLength * 100000 -
                    candidate.futureOptions *
                        100 -
                    candidate.balance +
                    candidate.noise;

                const nextState = {
                    vertex:
                        candidate.nextVertex,

                    usedMask:
                        candidate.nextMask,

                    chain: [
                        ...state.chain,
                        candidate.edge.fragment
                    ],

                    length:
                        nextLength,

                    score
                };

                const key =
                    String(
                        candidate.nextVertex.id
                    ) +
                    "|" +
                    candidate.nextMask
                        .toString(36);

                const previous =
                    seen.get(key);

                if (!previous) {

                    seen.set(
                        key,
                        nextState
                    );

                    continue;
                }

                if (
                    nextState.score >
                    previous.score
                ) {

                    seen.set(
                        key,
                        nextState
                    );

                    continue;
                }

                if (
                    nextState.score ===
                        previous.score &&
                    compareChains(
                        nextState.chain,
                        previous.chain
                    ) < 0
                ) {

                    seen.set(
                        key,
                        nextState
                    );
                }
            }
        }

        if (
            bestChain.length ===
            activeEdges.length
        ) {
            break;
        }

        const nextBeam = [
            ...seen.values()
        ];

        /*
         * Стабильная сортировка следующего луча.
         */
        nextBeam.sort((
            first,
            second
        ) => {

            if (
                first.score !==
                second.score
            ) {

                return (
                    second.score -
                    first.score
                );
            }

            if (
                first.length !==
                second.length
            ) {

                return (
                    second.length -
                    first.length
                );
            }

            const vertexDifference =
                String(
                    first.vertex.id
                ).localeCompare(
                    String(second.vertex.id)
                );

            if (vertexDifference !== 0) {
                return vertexDifference;
            }

            const maskDifference =
                first.usedMask
                    .toString(36)
                    .localeCompare(
                        second.usedMask
                            .toString(36)
                    );

            if (maskDifference !== 0) {
                return maskDifference;
            }

            return compareChains(
                first.chain,
                second.chain
            );
        });

        /*
         * Оставляем только beamWidth
         * лучших состояний.
         */
        if (
            nextBeam.length >
            beamWidth
        ) {

            nextBeam.length =
                beamWidth;
        }

        beam = nextBeam;
    }

    const elapsed =
        Date.now() - startedAt;

    console.log(
        `Beam Search time: ${elapsed} ms`
    );

    return bestChain;
}

validateChain(chain) {

    if (
        !Array.isArray(chain) ||
        chain.length === 0
    ) {
        return false;
    }

    const uniqueFragments =
        new Set(chain);

    if (
        uniqueFragments.size !==
        chain.length
    ) {
        return false;
    }

    for (
        let index = 0;
        index < chain.length - 1;
        index++
    ) {

        const currentEnd =
            String(
                chain[index]
            ).slice(-2);

        const nextStart =
            String(
                chain[index + 1]
            ).slice(0, 2);

        if (
            currentEnd !==
            nextStart
        ) {
            return false;
        }
    }

    return true;
}

buildResult(chain) {

    if (
        !Array.isArray(chain) ||
        chain.length === 0
    ) {
        return "";
    }

    /*
     * Первый фрагмент записываем полностью.
     */
    let result =
        String(chain[0]);

    /*
     * В каждом следующем фрагменте первые
     * две цифры уже совпадают с последними
     * двумя цифрами предыдущего фрагмента.
     *
     * Поэтому добавляем только четыре
     * оставшиеся цифры.
     */
    for (
        let index = 1;
        index < chain.length;
        index++
    ) {

        result +=
            String(
                chain[index]
            ).slice(2);
    }

    return result;
}

solve() {

    const totalStartedAt =
        Date.now();

    console.log(
        "Loading data..."
    );

    this.loadData();

    console.log(
        "Building graph..."
    );

    this.buildGraph();

    /*
     * Жадный алгоритм используется
     * как быстрый базовый вариант.
     */
    console.log(
        "\nRunning Greedy..."
    );

    const greedyStartedAt =
        Date.now();

    const greedyResult =
        this.greedy();

    const greedyTime =
        Date.now() -
        greedyStartedAt;

    const greedyValid =
        this.validateChain(
            greedyResult
        );

    console.log(
        `Greedy: ${greedyResult.length}`
    );

    console.log(
        `Greedy valid: ${greedyValid}`
    );

    console.log(
        `Greedy time: ${greedyTime} ms`
    );

    /*
     * Основной алгоритм поиска.
     */
    console.log(
        "\nRunning Beam Search..."
    );

    const beamResult =
        this.smartDFS();

    const beamValid =
        this.validateChain(
            beamResult
        );

    console.log(
        `Beam Search: ${beamResult.length}`
    );

    console.log(
        `Beam Search valid: ${beamValid}`
    );

    /*
     * Выбираем самый длинный
     * корректный результат.
     */
    let bestResult = [];

    if (greedyValid) {

        bestResult =
            greedyResult;
    }

    if (
        beamValid &&
        beamResult.length >
            bestResult.length
    ) {

        bestResult =
            beamResult;
    }

    const resultValid =
        this.validateChain(
            bestResult
        );

    const resultString =
        this.buildResult(
            bestResult
        );

    const totalTime =
        Date.now() -
        totalStartedAt;

    console.log(
        "\n========== RESULT =========="
    );

    console.log(
    `Fragments in chain: ${bestResult.length}`
);

    console.log(
        `Result valid: ${resultValid}`
    );

    console.log(
        `Result string length: ${resultString.length}`
    );

    console.log(
        `Total runtime: ${totalTime} ms`
    );

    console.log(
        "\nResult string:"
    );

    console.log(
        resultString
    );

    return resultString;
}
}

/*
 * Имя входного файла можно передать
 * первым аргументом командной строки.
 *
 * Если аргумент не указан,
 * используется data.txt.
 */
const fileName =
    process.argv[2] ||
    "data.txt";

const solver =
    new PuzzleSolver(fileName);

solver.solve();