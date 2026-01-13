async function fetchData(url, params = {}) {
  try {
    const response = await axios.get(url, { params });
    return response.data;
  } catch (error) {
    console.error(`데이터를 가져오는 중 오류가 발생했습니다 (${url}):`, error);
    alert(`데이터를 가져오는 중 오류가 발생했습니다.`);
    return [];
  }
}

export default fetchData;