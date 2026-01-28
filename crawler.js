const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');
const cheerio = require('cheerio');

const DATA_FILE = path.join(__dirname, 'data.json');
const MEAL_PLAN_URL = 'https://today.jnu.ac.kr/Program/MealPlan.aspx';

// 식당 정보 매핑
const RESTAURANT_MAP = {
    '용봉 - 제1학생마루식당': '제1학생마루',
    '햇들마루': '햇들마루',
    '제2학생마루': '제2학생마루',
    '학동 - 명학회관': '명학회관',
    '여수 - 학생회관': '여수 학생회관',
    '화순 - 여미샘': '화순 여미샘'
};

// 식사 타입 매핑
function parseMealType(text) {
    const lowerText = text.toLowerCase();
    if (lowerText.includes('조식') || lowerText.includes('breakfast')) {
        return 'breakfast';
    }
    if (lowerText.includes('중식')) {
        if (lowerText.includes('간편식') || lowerText.includes('to go')) {
            return 'lunch_simple';
        }
        if (lowerText.includes('일품')) {
            return 'lunch_special';
        }
        if (lowerText.includes('한식')) {
            return 'lunch_korean';
        }
        return 'lunch_korean'; // 기본값
    }
    if (lowerText.includes('석식') || lowerText.includes('dinner')) {
        return 'dinner';
    }
    return null;
}

// 날짜 문자열을 YYYY-MM-DD 형식으로 변환
function parseDate(dateStr) {
    // "01-22 (목)" 형식을 "2026-01-22" 형식으로 변환
    const match = dateStr.match(/(\d{2})-(\d{2})/);
    if (!match) return null;
    
    const month = parseInt(match[1], 10);
    const day = parseInt(match[2], 10);
    const now = new Date();
    const currentYear = now.getFullYear();
    
    // 현재 날짜 기준으로 연도 결정 (1월이면 작년일 수도 있음)
    let year = currentYear;
    if (month === 12 && now.getMonth() === 0) {
        year = currentYear - 1;
    } else if (month === 1 && now.getMonth() === 11) {
        year = currentYear + 1;
    }
    
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * 전남대학교 식단표를 크롤링하는 함수
 * @returns {Promise<Array>} 식단 데이터 배열
 */
async function crawlMealData() {
    // 파싱 통계 수집
    const stats = {
        totalTables: 0,
        restaurantTables: {},
        foodMonthCells: 0,
        menuContainers: 0,
        parsedMeals: 0,
        failedParses: {
            noDate: 0,
            noMealType: 0,
            noMenuItems: 0,
            emptyMenu: 0
        }
    };

    try {
        console.log('🕷️  전남대학교 식단표 크롤링 시작...');
        
        // axios 타임아웃 설정 (30초)
        const response = await axios.get(MEAL_PLAN_URL, {
            timeout: 30000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        const $ = cheerio.load(response.data);
        
        // HTML 구조 분석 로그
        const totalTables = $('table').length;
        const foodMonthCells = $('.food_month').length;
        const menuContainers = $('.menu-container').length;
        
        stats.totalTables = totalTables;
        stats.foodMonthCells = foodMonthCells;
        stats.menuContainers = menuContainers;
        
        console.log(`📊 HTML 구조 분석:`);
        console.log(`   - 테이블 개수: ${totalTables}`);
        console.log(`   - .food_month 셀 개수: ${foodMonthCells}`);
        console.log(`   - .menu-container 개수: ${menuContainers}`);

        const meals = [];
        let currentRestaurant = null;

        // 페이지 전체를 순회하며 식당과 식단 정보 추출
        $('h5, h4, table').each((index, element) => {
            const $el = $(element);
            const tagName = (element && (element.name || element.tagName) ? (element.name || element.tagName) : '').toLowerCase();
            const text = $el.text().trim();

            // 식당명 추출 (h5 또는 h4 태그에서)
            if ((tagName === 'h5' || tagName === 'h4') && text) {
                // 식당명 매핑 확인
                for (const [key, value] of Object.entries(RESTAURANT_MAP)) {
                    if (text.includes(key)) {
                        currentRestaurant = value;
                        if (!stats.restaurantTables[currentRestaurant]) {
                            stats.restaurantTables[currentRestaurant] = 0;
                        }
                        console.log(`📍 식당 발견: ${currentRestaurant}`);
                        break;
                    }
                }
            }

            // 테이블에서 식단 정보 추출
            if (tagName === 'table' && currentRestaurant) {
                stats.restaurantTables[currentRestaurant] = (stats.restaurantTables[currentRestaurant] || 0) + 1;
                const $table = $el;
                const $rows = $table.find('tr');

                // 식사 타입 추출 (여러 방법 시도)
                let mealType = null;
                const $menuContainer = $table.closest('.menu-container');
                
                // 방법 1: menu-container 안의 <p>에서 찾기
                if ($menuContainer.length > 0) {
                    const menuHeaderText = $menuContainer.find('p').first().text().trim();
                    mealType = parseMealType(menuHeaderText);
                }
                
                // 방법 2: 테이블 위의 텍스트에서 찾기 (fallback)
                if (!mealType) {
                    const $prevElements = $table.prevAll('h5, h4, p, div').slice(0, 3);
                    for (let i = 0; i < $prevElements.length; i++) {
                        const prevText = $($prevElements[i]).text().trim();
                        mealType = parseMealType(prevText);
                        if (mealType) break;
                    }
                }

                // 테이블 행 파싱
                $rows.each((rowIndex, row) => {
                    const $row = $(row);
                    const $cells = $row.find('td, th');
                    
                    // 헤더 행 스킵
                    if ($row.find('th').length > 0) {
                        return;
                    }
                    
                    if ($cells.length >= 2) {
                        // 날짜 셀 찾기 (여러 방법 시도)
                        let dateCell = '';
                        let dateCellIndex = -1;
                        
                        // 방법 1: .food_month 클래스로 찾기 (가장 확실)
                        const $foodMonthCell = $row.find('.food_month');
                        if ($foodMonthCell.length > 0) {
                            dateCell = $foodMonthCell.text().trim();
                            dateCellIndex = $cells.index($foodMonthCell[0]);
                        } else {
                            // 방법 2: 첫 번째 셀 사용 (fallback)
                            dateCell = $cells.eq(0).text().trim();
                            dateCellIndex = 0;
                        }
                        
                        // 메뉴 셀 찾기 (날짜 셀 다음 셀 또는 인덱스 2)
                        let menuCell = '';
                        if (dateCellIndex === 0) {
                            // 날짜가 첫 번째면, 세 번째 셀(내용) 또는 두 번째 셀(메뉴명) 사용
                            menuCell = $cells.eq(2).text().trim() || $cells.eq(1).text().trim();
                        } else {
                            // 날짜가 다른 위치면 다음 셀 사용
                            menuCell = $cells.eq(dateCellIndex + 1).text().trim() || $cells.eq(2).text().trim();
                        }

                        // 날짜 파싱
                        const date = parseDate(dateCell);
                        
                        // "등록된 식단표가 존재하지 않습니다" 체크
                        if (date && menuCell && !menuCell.includes('등록된 식단표가 존재하지 않습니다')) {
                            // 식사 타입이 아직 없으면 셀 텍스트로 보정
                            if (!mealType) {
                                const menuNameCell = $cells.eq(1).text().trim();
                                mealType = parseMealType(menuNameCell) || parseMealType(menuCell);
                            }

                            // 메뉴 항목 파싱 (쉼표나 줄바꿈으로 구분)
                            const items = menuCell
                                .split(/[,，\n]/)
                                .map(item => item.trim())
                                .filter(item => item && item.length > 0);

                            // 파싱 검증 및 통계
                            if (!date) {
                                stats.failedParses.noDate++;
                                console.log(`  ⚠️ 날짜 파싱 실패: "${dateCell}"`);
                            } else if (!mealType) {
                                stats.failedParses.noMealType++;
                                console.log(`  ⚠️ 식사 타입 파싱 실패: "${menuCell.substring(0, 50)}..."`);
                            } else if (items.length === 0) {
                                stats.failedParses.noMenuItems++;
                                console.log(`  ⚠️ 메뉴 항목 없음: "${menuCell.substring(0, 50)}..."`);
                            } else {
                                meals.push({
                                    restaurant: currentRestaurant,
                                    date: date,
                                    type: mealType,
                                    items: items
                                });
                                stats.parsedMeals++;
                                console.log(`  ✓ ${date} ${mealType}: ${items.length}개 메뉴`);
                            }
                        } else if (!date) {
                            stats.failedParses.noDate++;
                        } else if (!menuCell || menuCell.includes('등록된 식단표가 존재하지 않습니다')) {
                            stats.failedParses.emptyMenu++;
                        }
                    }
                });
            }
        });

        // 파싱 통계 출력
        console.log(`\n📊 파싱 통계:`);
        console.log(`   - 성공적으로 파싱된 식단: ${stats.parsedMeals}개`);
        console.log(`   - 식당별 테이블 수:`);
        Object.entries(stats.restaurantTables).forEach(([restaurant, count]) => {
            console.log(`     • ${restaurant}: ${count}개`);
        });
        console.log(`   - 파싱 실패:`);
        console.log(`     • 날짜 파싱 실패: ${stats.failedParses.noDate}건`);
        console.log(`     • 식사 타입 파싱 실패: ${stats.failedParses.noMealType}건`);
        console.log(`     • 메뉴 항목 없음: ${stats.failedParses.noMenuItems}건`);
        console.log(`     • 빈 메뉴: ${stats.failedParses.emptyMenu}건`);

        if (stats.parsedMeals === 0 && stats.totalTables > 0) {
            console.log(`\n⚠️  경고: 테이블은 발견되었지만 파싱된 식단이 없습니다.`);
            console.log(`   HTML 구조가 변경되었을 수 있습니다.`);
        }

        console.log(`\n✅ 총 ${meals.length}개의 식단 데이터를 크롤링했습니다.`);
        return meals;

    } catch (error) {
        if (error.code === 'ECONNABORTED') {
            console.error('❌ 크롤링 타임아웃 오류:', error.message);
        } else if (error.response) {
            console.error('❌ HTTP 오류:', error.response.status, error.response.statusText);
        } else {
            console.error('❌ 크롤링 오류:', error.message);
        }
        return [];
    }
}

/**
 * data.json 파일에 식단 데이터 저장
 */
async function saveCrawledData(meals) {
    try {
        const data = await fs.readFile(DATA_FILE, 'utf8');
        const mealData = JSON.parse(data);
        
        // 기존 데이터와 병합 (같은 식당, 날짜, 타입은 덮어쓰기)
        meals.forEach(meal => {
            const index = mealData.meals.findIndex(
                m => m.restaurant === meal.restaurant && 
                     m.date === meal.date && 
                     m.type === meal.type
            );
            
            if (index !== -1) {
                mealData.meals[index] = meal;
            } else {
                mealData.meals.push(meal);
            }
        });
        
        mealData.lastUpdate = new Date().toISOString();
        
        await fs.writeFile(DATA_FILE, JSON.stringify(mealData, null, 2), 'utf8');
        console.log('✅ 식단 데이터가 저장되었습니다.');
        return true;
    } catch (error) {
        console.error('❌ 데이터 저장 실패:', error);
        return false;
    }
}

// 명령줄에서 실행
if (require.main === module) {
    console.log('🕷️  전남대학교 식단표 크롤러 시작');
    
    crawlMealData()
        .then(meals => {
            if (meals.length > 0) {
                return saveCrawledData(meals);
            } else {
                console.log('⚠️  크롤링된 데이터가 없습니다.');
                process.exit(1);
            }
        })
        .then(success => {
            if (success) {
                console.log('🎉 크롤링 완료!');
                process.exit(0);
            } else {
                process.exit(1);
            }
        })
        .catch(error => {
            console.error('❌ 크롤링 실패:', error);
            process.exit(1);
        });
}

module.exports = { crawlMealData };
