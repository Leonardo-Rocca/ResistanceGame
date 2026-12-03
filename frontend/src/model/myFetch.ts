type Methods = 'DELETE' | 'POST' | 'GET' | 'PUT' | 'OPTIONS'

export const myFetch = (fetchUrl: string, method: Methods, body?: any, token?: string) => {
    const headers: Record<string, string> = {'Content-Type': 'application/json'};
    if (token)
        headers['X-Player-Token'] = token;

    const props: RequestInit = {method, headers};
    if (body)
        props.body = JSON.stringify(body);
    return fetch(fetchUrl, props);
};
